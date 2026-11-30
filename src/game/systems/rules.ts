import { DELTA, type Dir, type Point, Tile } from '../mazes/grid';
import { keyBit, GOLD_BIT, type Level } from '../levels/types';

/**
 * Regras de movimento PURAS — usadas tanto pelo jogo quanto pelo solucionador
 * e pelos testes. Assim, o que o solucionador prova ser possível é exatamente
 * o que o jogador consegue fazer.
 */
export interface MoveState {
  x: number;
  y: number;
  /** Bits das chaves coletadas (cores + dourada). */
  keys: number;
}

export type MoveEvent =
  | { type: 'step'; x: number; y: number; slide: boolean }
  | { type: 'key'; index: number; x: number; y: number }
  | { type: 'goldKey'; x: number; y: number }
  | { type: 'door'; index: number; x: number; y: number }
  | { type: 'teleport'; from: Point; to: Point; tunnel: number }
  | { type: 'exit'; x: number; y: number };

export type BlockReason = 'wall' | 'water' | 'door' | 'timed' | 'edge';

export interface MoveOutcome {
  moved: boolean;
  state: MoveState;
  events: MoveEvent[];
  blocked?: BlockReason;
  /** Cor da porta que bloqueou (para mostrar "precisa da chave"). */
  blockedDoor?: number;
}

export interface MoveEnv {
  /** Obstáculo temporizado aberto neste instante? (solucionador: sempre true) */
  isTimedOpen(x: number, y: number): boolean;
}

export const ALWAYS_OPEN: MoveEnv = { isTimedOpen: () => true };

/** Índices auxiliares pré-calculados por fase para consultas O(1). */
export interface LevelIndex {
  door: Map<number, number>;
  key: Map<number, number>;
  tunnel: Map<number, { to: Point; tunnel: number }>;
  timed: Set<number>;
  goldKey: number;
}

const indexCache = new WeakMap<Level, LevelIndex>();

export function levelIndex(level: Level): LevelIndex {
  let idx = indexCache.get(level);
  if (idx) return idx;
  const w = level.grid.width;
  const k = (p: Point) => p.y * w + p.x;
  idx = {
    door: new Map(level.doors.map((d, i) => [k(d), i])),
    key: new Map(level.keys.map((d, i) => [k(d), i])),
    tunnel: new Map(),
    timed: new Set(level.timed.map(k)),
    goldKey: level.goldKey ? k(level.goldKey) : -1,
  };
  level.tunnels.forEach((t, i) => {
    idx!.tunnel.set(k(t.a), { to: t.b, tunnel: i });
    idx!.tunnel.set(k(t.b), { to: t.a, tunnel: i });
  });
  indexCache.set(level, idx);
  return idx;
}

function canEnter(level: Level, idx: LevelIndex, s: MoveState, x: number, y: number, env: MoveEnv): { ok: true } | { ok: false; reason: BlockReason; door?: number } {
  const g = level.grid;
  if (!g.inBounds(x, y)) return { ok: false, reason: 'edge' };
  const t = g.get(x, y);
  if (t === Tile.Wall) return { ok: false, reason: 'wall' };
  if (t === Tile.Water) return { ok: false, reason: 'water' };
  const id = y * g.width + x;
  if (t === Tile.Door) {
    const di = idx.door.get(id)!;
    if (!(s.keys & keyBit(level.doors[di].color))) return { ok: false, reason: 'door', door: di };
  }
  if (idx.timed.has(id) && !env.isTimedOpen(x, y)) return { ok: false, reason: 'timed' };
  return { ok: true };
}

/** Executa um movimento a partir de `s` na direção `dir`. */
export function applyMove(level: Level, s: MoveState, dir: Dir, env: MoveEnv = ALWAYS_OPEN): MoveOutcome {
  const idx = levelIndex(level);
  const g = level.grid;
  const d = DELTA[dir];
  const events: MoveEvent[] = [];
  let cur: MoveState = { ...s };

  const first = canEnter(level, idx, cur, cur.x + d.x, cur.y + d.y, env);
  if (!first.ok) return { moved: false, state: cur, events, blocked: first.reason, blockedDoor: first.door };

  let slide = false;
  // Limite de segurança para deslizes (nunca deve ser atingido).
  for (let guard = 0; guard < g.width * g.height; guard++) {
    const nx = cur.x + d.x;
    const ny = cur.y + d.y;
    const id = ny * g.width + nx;
    if (g.get(nx, ny) === Tile.Door) events.push({ type: 'door', index: idx.door.get(id)!, x: nx, y: ny });
    cur = { ...cur, x: nx, y: ny };
    events.push({ type: 'step', x: nx, y: ny, slide });

    const ki = idx.key.get(id);
    if (ki !== undefined && !(cur.keys & keyBit(level.keys[ki].color))) {
      cur.keys |= keyBit(level.keys[ki].color);
      events.push({ type: 'key', index: ki, x: nx, y: ny });
    }
    if (id === idx.goldKey && !(cur.keys & GOLD_BIT)) {
      cur.keys |= GOLD_BIT;
      events.push({ type: 'goldKey', x: nx, y: ny });
    }
    if (nx === level.exit.x && ny === level.exit.y) {
      events.push({ type: 'exit', x: nx, y: ny });
      break;
    }
    const tun = idx.tunnel.get(id);
    if (tun) {
      events.push({ type: 'teleport', from: { x: nx, y: ny }, to: tun.to, tunnel: tun.tunnel });
      cur = { ...cur, x: tun.to.x, y: tun.to.y };
      break;
    }
    if (g.get(nx, ny) !== Tile.Ice) break;
    // No gelo: continua deslizando enquanto houver caminho livre.
    const next = canEnter(level, idx, cur, cur.x + d.x, cur.y + d.y, env);
    if (!next.ok) break;
    slide = true;
  }
  return { moved: true, state: cur, events };
}
