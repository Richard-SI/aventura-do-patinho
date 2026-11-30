import { DIRS, type Dir, type Point } from '../mazes/grid';
import type { Level } from '../levels/types';
import { applyMove, type MoveState, type MoveEnv, ALWAYS_OPEN } from './rules';

/**
 * Solucionador por busca em largura (BFS) sobre o espaço de estados
 * (posição + chaves coletadas). Obstáculos temporizados são considerados
 * abertos (o jogador sempre pode esperar), e os patrulheiros nunca ficam
 * no caminho necessário (garantido na geração e validado nos testes).
 */
export interface Solution {
  dirs: Dir[];
  /** Todos os tiles percorridos, incluindo deslizes no gelo e túneis. */
  trail: Point[];
  states: MoveState[];
}

const stateKey = (s: MoveState, w: number, h: number) => (s.keys * h + s.y) * w + s.x;

export interface SolveOptions {
  env?: MoveEnv;
  /** Tiles extras considerados bloqueados (usado para testar patrulheiros). */
  blocked?: Set<number>;
  /** Objetivo personalizado (padrão: saída). */
  goal?: (s: MoveState) => boolean;
}

export function solveFrom(level: Level, from: MoveState, opts: SolveOptions = {}): Solution | null {
  const { width: w, height: h } = level.grid;
  const env = opts.env ?? ALWAYS_OPEN;
  const goal = opts.goal ?? ((s: MoveState) => s.x === level.exit.x && s.y === level.exit.y);
  if (goal(from)) return { dirs: [], trail: [{ x: from.x, y: from.y }], states: [from] };

  const prev = new Map<number, { k: number; dir: Dir; state: MoveState; trail: Point[] }>();
  const startK = stateKey(from, w, h);
  const seen = new Set<number>([startK]);
  const queue: MoveState[] = [from];
  for (let qi = 0; qi < queue.length; qi++) {
    const s = queue[qi];
    const sk = stateKey(s, w, h);
    for (const dir of DIRS) {
      const out = applyMove(level, s, dir, env);
      if (!out.moved) continue;
      if (opts.blocked && out.events.some((e) => e.type === 'step' && opts.blocked!.has(e.y * w + e.x))) continue;
      const nk = stateKey(out.state, w, h);
      if (seen.has(nk)) continue;
      seen.add(nk);
      const trail: Point[] = [];
      for (const e of out.events) {
        if (e.type === 'step') trail.push({ x: e.x, y: e.y });
        if (e.type === 'teleport') trail.push({ ...e.to });
      }
      prev.set(nk, { k: sk, dir, state: out.state, trail });
      if (goal(out.state)) return rebuild(prev, nk, startK, from);
      queue.push(out.state);
    }
  }
  return null;
}

function rebuild(prev: Map<number, { k: number; dir: Dir; state: MoveState; trail: Point[] }>, end: number, start: number, from: MoveState): Solution {
  const dirs: Dir[] = [];
  const parts: Point[][] = [];
  const states: MoveState[] = [];
  let k = end;
  while (k !== start) {
    const p = prev.get(k)!;
    dirs.push(p.dir);
    parts.push(p.trail);
    states.push(p.state);
    k = p.k;
  }
  dirs.reverse();
  parts.reverse();
  states.reverse();
  return { dirs, trail: [{ x: from.x, y: from.y }, ...parts.flat()], states: [from, ...states] };
}

export function solve(level: Level, opts: SolveOptions = {}): Solution | null {
  return solveFrom(level, { x: level.start.x, y: level.start.y, keys: 0 }, opts);
}

/** Todos os estados alcançáveis a partir do início. */
export function reachableStates(level: Level, env: MoveEnv = ALWAYS_OPEN): MoveState[] {
  const { width: w, height: h } = level.grid;
  const start: MoveState = { x: level.start.x, y: level.start.y, keys: 0 };
  const seen = new Set<number>([stateKey(start, w, h)]);
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const s = queue[qi];
    if (s.x === level.exit.x && s.y === level.exit.y) continue;
    for (const dir of DIRS) {
      const out = applyMove(level, s, dir, env);
      if (!out.moved) continue;
      const nk = stateKey(out.state, w, h);
      if (seen.has(nk)) continue;
      seen.add(nk);
      queue.push(out.state);
    }
  }
  return queue;
}

/** Tiles (id) visitáveis a partir do início, contando deslizes/túneis. */
export function reachableTiles(level: Level, opts: SolveOptions = {}): Set<number> {
  const w = level.grid.width;
  const tiles = new Set<number>([level.start.y * w + level.start.x]);
  const { height: h } = level.grid;
  const start: MoveState = { x: level.start.x, y: level.start.y, keys: 0 };
  const seen = new Set<number>([stateKey(start, w, h)]);
  const queue = [start];
  for (let qi = 0; qi < queue.length; qi++) {
    const s = queue[qi];
    for (const dir of DIRS) {
      const out = applyMove(level, s, dir, opts.env ?? ALWAYS_OPEN);
      if (!out.moved) continue;
      if (opts.blocked && out.events.some((e) => e.type === 'step' && opts.blocked!.has(e.y * w + e.x))) continue;
      for (const e of out.events) if (e.type === 'step') tiles.add(e.y * w + e.x);
      tiles.add(out.state.y * w + out.state.x);
      const nk = stateKey(out.state, w, h);
      if (seen.has(nk)) continue;
      seen.add(nk);
      queue.push(out.state);
    }
  }
  return tiles;
}

/**
 * Verifica que nenhum estado alcançável fica "preso" (sem conseguir chegar
 * à saída). Importante para o gelo: deslizar nunca pode travar a fase.
 */
export function findSoftlock(level: Level): MoveState | null {
  const { width: w, height: h } = level.grid;
  const start: MoveState = { x: level.start.x, y: level.start.y, keys: 0 };
  const isExit = (s: MoveState) => s.x === level.exit.x && s.y === level.exit.y;
  const ids = new Map<number, number>();
  const states: MoveState[] = [start];
  ids.set(stateKey(start, w, h), 0);
  const reverse: number[][] = [[]];
  for (let qi = 0; qi < states.length; qi++) {
    const s = states[qi];
    if (isExit(s)) continue;
    for (const dir of DIRS) {
      const out = applyMove(level, s, dir);
      if (!out.moved) continue;
      const nk = stateKey(out.state, w, h);
      let id = ids.get(nk);
      if (id === undefined) {
        id = states.length;
        ids.set(nk, id);
        states.push(out.state);
        reverse.push([]);
      }
      reverse[id].push(qi);
    }
  }
  // BFS reverso a partir dos estados de saída.
  const good = new Uint8Array(states.length);
  const queue: number[] = [];
  states.forEach((s, i) => {
    if (isExit(s)) {
      good[i] = 1;
      queue.push(i);
    }
  });
  for (let qi = 0; qi < queue.length; qi++) {
    for (const p of reverse[queue[qi]]) {
      if (!good[p]) {
        good[p] = 1;
        queue.push(p);
      }
    }
  }
  const bad = states.findIndex((_, i) => !good[i]);
  return bad === -1 ? null : states[bad];
}

/** Dica: próximos tiles do melhor caminho a partir da posição atual. */
export function hintPath(level: Level, from: MoveState, maxTiles = 7): Point[] {
  const sol = solveFrom(level, from);
  if (!sol) return [];
  return sol.trail.slice(1, 1 + maxTiles);
}
