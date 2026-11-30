import { Rng, hashSeed } from '../mazes/rng';
import { generateMaze, cellToTile, type CellMaze } from '../mazes/generator';
import { DIRS, DELTA, Tile, type Point, type TileGrid } from '../mazes/grid';
import { KEY_COLORS, type Level, type LevelSpec, type LevelMetrics, type TimedTile, type Patroller, type TunnelPair } from './types';
import { levelSpec, LEVEL_TIPS } from './worlds';
import { solve, findSoftlock, reachableTiles } from '../systems/solver';

/** Busca em largura simples no grid (portas contam como bloqueio quando `doorsBlock`). */
function bfs(grid: TileGrid, from: Point, blocked?: Set<number>): Int32Array {
  const w = grid.width;
  const dist = new Int32Array(w * grid.height).fill(-1);
  const q = [from.y * w + from.x];
  dist[q[0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    const x = c % w;
    const y = (c / w) | 0;
    for (const d of DIRS) {
      const nx = x + DELTA[d].x;
      const ny = y + DELTA[d].y;
      if (!grid.isWalkable(nx, ny)) continue;
      const n = ny * w + nx;
      if (dist[n] !== -1 || blocked?.has(n)) continue;
      dist[n] = dist[c] + 1;
      q.push(n);
    }
  }
  return dist;
}

function pathBetween(grid: TileGrid, a: Point, b: Point): Point[] {
  const w = grid.width;
  const dist = bfs(grid, b);
  const path: Point[] = [a];
  let cur = a;
  while (cur.x !== b.x || cur.y !== b.y) {
    const d = dist[cur.y * w + cur.x];
    let next: Point | null = null;
    for (const dir of DIRS) {
      const nx = cur.x + DELTA[dir].x;
      const ny = cur.y + DELTA[dir].y;
      if (grid.isWalkable(nx, ny) && dist[ny * w + nx] === d - 1) {
        next = { x: nx, y: ny };
        break;
      }
    }
    if (!next) break;
    path.push(next);
    cur = next;
  }
  return path;
}

const pid = (p: Point, w: number) => p.y * w + p.x;

/**
 * Verdadeiro se remover `removed` desconecta algum tile caminhável do início.
 * Patrulheiros só andam em trechos que NÃO são cortes: sempre existe outro
 * caminho, então o patinho nunca fica preso atrás de um bichinho.
 */
export function isCut(grid: TileGrid, start: Point, removed: Set<number>): boolean {
  const dist = bfs(grid, start, removed);
  let missing = false;
  grid.forEach((x, y) => {
    const id = y * grid.width + x;
    if (!missing && grid.isWalkable(x, y) && !removed.has(id) && dist[id] === -1) missing = true;
  });
  return missing;
}
const fromId = (id: number, w: number): Point => ({ x: id % w, y: (id / w) | 0 });

function cellTiles(maze: CellMaze): Point[] {
  const out: Point[] = [];
  for (let y = 0; y < maze.rows; y++)
    for (let x = 0; x < maze.cols; x++) if (maze.active[y * maze.cols + x]) out.push({ x: cellToTile(x), y: cellToTile(y) });
  return out;
}

/** Transforma o labirinto em ilhas (água entre elas, pontes ligando ilhas). */
function applyIslands(maze: CellMaze, rng: Rng) {
  const { cols, rows, grid } = maze;
  const island = new Int32Array(cols * rows).fill(-1);
  const order = rng.shuffle([...Array(cols * rows).keys()].filter((i) => maze.active[i]));
  let id = 0;
  for (const startCell of order) {
    if (island[startCell] !== -1) continue;
    const target = rng.int(2, 6);
    const q = [startCell];
    island[startCell] = id;
    let size = 1;
    for (let i = 0; i < q.length && size < target; i++) {
      const c = q[i];
      const cx = c % cols;
      const cy = (c / cols) | 0;
      for (const d of rng.shuffle([...DIRS])) {
        const nx = cx + DELTA[d].x;
        const ny = cy + DELTA[d].y;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const n = ny * cols + nx;
        if (!maze.active[n] || island[n] !== -1) continue;
        if (grid.get(cellToTile(cx) + DELTA[d].x, cellToTile(cy) + DELTA[d].y) === Tile.Wall) continue;
        island[n] = id;
        q.push(n);
        if (++size >= target) break;
      }
    }
    id++;
  }
  const cellIsland = (cx: number, cy: number) => (cx < 0 || cy < 0 || cx >= cols || cy >= rows ? -2 : maze.active[cy * cols + cx] ? island[cy * cols + cx] : -2);
  grid.forEach((x, y, t) => {
    const xOdd = x % 2 === 1;
    const yOdd = y % 2 === 1;
    if (xOdd && yOdd) return; // célula
    let ids: number[];
    if (xOdd) ids = [cellIsland((x - 1) / 2, y / 2 - 1), cellIsland((x - 1) / 2, y / 2)];
    else if (yOdd) ids = [cellIsland(x / 2 - 1, (y - 1) / 2), cellIsland(x / 2, (y - 1) / 2)];
    else ids = [cellIsland(x / 2 - 1, y / 2 - 1), cellIsland(x / 2, y / 2 - 1), cellIsland(x / 2 - 1, y / 2), cellIsland(x / 2, y / 2)];
    const same = ids.every((v) => v >= 0 && v === ids[0]);
    if (t === Tile.Wall) grid.set(x, y, same ? Tile.Wall : Tile.Water);
    else if (t === Tile.Floor && !same) grid.set(x, y, Tile.Bridge);
  });
}

interface BuildCtx {
  n: number;
  spec: LevelSpec;
  rng: Rng;
  maze: CellMaze;
  grid: TileGrid;
  reserved: Set<number>;
}

function computeMetrics(level: Level, trail: Point[]): LevelMetrics {
  const g = level.grid;
  let walkable = 0;
  let junctions = 0;
  let deadEnds = 0;
  g.forEach((x, y) => {
    if (!g.isWalkable(x, y)) return;
    walkable++;
    const d = g.degree(x, y);
    if (d >= 3) junctions++;
    if (d === 1) deadEnds++;
  });
  const seen = new Set<number>();
  let decisions = 0;
  for (const p of trail) {
    const k = pid(p, g.width);
    if (seen.has(k)) continue;
    seen.add(k);
    if (g.degree(p.x, p.y) >= 3) decisions++;
  }
  const obstacles = level.timed.length + level.patrollers.length + level.tunnels.length;
  let ice = 0;
  g.forEach((_x, _y, t) => t === Tile.Ice && ice++);
  const solutionLength = trail.length - 1;
  const cells = level.spec.cols * level.spec.rows;
  const difficulty =
    solutionLength * 0.5 + decisions * 3 + deadEnds * 1.2 + junctions * 0.8 + level.keys.length * 10 + obstacles * 4 + ice * 0.3 + cells * 0.15;
  return { cells, walkable, junctions, deadEnds, solutionLength, decisions, obstacles, keys: level.keys.length, difficulty: Math.round(difficulty) };
}

function tryBuild(n: number, attempt: number): Level | null {
  const spec = levelSpec(n);
  const seed = hashSeed(n, attempt, 0x0d0c);
  const rng = new Rng(seed);
  const maze = generateMaze({ ...spec, seed: hashSeed(seed, 7) });
  const grid = maze.grid;
  const w = grid.width;
  const ctx: BuildCtx = { n, spec, rng, maze, grid, reserved: new Set() };

  // 1) Início e saída: extremos do labirinto (diâmetro), garantindo boa distância.
  const cells = cellTiles(maze);
  const probe = rng.pick(cells);
  const d0 = bfs(grid, probe);
  const start = cells.reduce((a, b) => (d0[pid(b, w)] > d0[pid(a, w)] ? b : a));
  const d1 = bfs(grid, start);
  const maxD = Math.max(...cells.map((c) => d1[pid(c, w)]));
  const targetD = maxD * spec.exitFar;
  const exit = cells
    .filter((c) => d1[pid(c, w)] > 0)
    .reduce((a, b) => (Math.abs(d1[pid(b, w)] - targetD) < Math.abs(d1[pid(a, w)] - targetD) ? b : a));
  ctx.reserved.add(pid(start, w)).add(pid(exit, w));

  // 2) Portas e chaves (cada porta é um "corte": sem ela, não se chega à saída).
  const doors: Level['doors'] = [];
  const keys: Level['keys'] = [];
  const path = pathBetween(grid, start, exit);
  const pathSet = new Set(path.map((p) => pid(p, w)));
  for (let k = 0; k < spec.doors; k++) {
    const targetIdx = Math.floor(((k + 1) / (spec.doors + 1)) * path.length);
    let placed = false;
    for (let off = 0; off < path.length && !placed; off++) {
      for (const sign of [1, -1]) {
        const idx = targetIdx + off * sign;
        if (idx < 3 || idx > path.length - 3) continue;
        const p = path[idx];
        if ((p.x % 2 === 1) === (p.y % 2 === 1)) continue; // só conectores entre células
        const id = pid(p, w);
        if (ctx.reserved.has(id) || doors.some((d) => Math.abs(path.findIndex((q) => q.x === d.x && q.y === d.y) - idx) < 4)) continue;
        const dist = bfs(grid, start, new Set([id]));
        if (dist[pid(exit, w)] !== -1) continue; // não é corte
        doors.push({ x: p.x, y: p.y, color: KEY_COLORS[k] });
        placed = true;
        break;
      }
    }
    if (!placed) return null;
  }
  // Ordena as portas pela ordem no caminho.
  doors.sort((a, b) => path.findIndex((q) => q.x === a.x && q.y === a.y) - path.findIndex((q) => q.x === b.x && q.y === b.y));
  doors.forEach((d, i) => (d.color = KEY_COLORS[i]));
  const doorIds = doors.map((d) => pid(d, w));
  doorIds.forEach((id) => ctx.reserved.add(id));
  /** Região de cada tile: índice da primeira porta que precisa ser aberta antes. */
  const region = new Int32Array(w * grid.height).fill(-1);
  let prevReach: Int32Array | null = null;
  for (let k = 0; k <= doors.length; k++) {
    const blocked = new Set(doorIds.slice(k));
    const reach = bfs(grid, start, blocked);
    for (let i = 0; i < reach.length; i++) if (reach[i] !== -1 && region[i] === -1) region[i] = k;
    if (k < doors.length) {
      // Chave k: dentro da região recém-liberada, longe do caminho principal (exige desvio).
      const distPath = bfs(grid, path[0]);
      const candidates: { id: number; score: number }[] = [];
      for (let i = 0; i < reach.length; i++) {
        if (reach[i] === -1 || (prevReach && prevReach[i] !== -1) || ctx.reserved.has(i) || !grid.isWalkable(i % w, (i / w) | 0)) continue;
        if (grid.get(i % w, (i / w) | 0) === Tile.Door) continue;
        const p = fromId(i, w);
        const offPath = pathSet.has(i) ? 0 : 1;
        const deadEnd = grid.degree(p.x, p.y) === 1 ? 1 : 0;
        candidates.push({ id: i, score: offPath * 40 + deadEnd * 25 + Math.min(distPath[i], 30) * 0.5 + rng.next() * 10 });
      }
      if (!candidates.length) return null;
      candidates.sort((a, b) => b.score - a.score);
      const kp = fromId(candidates[0].id, w);
      keys.push({ ...kp, color: doors[k].color });
      ctx.reserved.add(candidates[0].id);
    }
    prevReach = reach;
  }
  doors.forEach((d) => grid.set(d.x, d.y, Tile.Door));

  // 3) Ilhas e pontes (Lago Azul / Reino das Nuvens).
  if (spec.islands) {
    applyIslands(maze, rng);
    doors.forEach((d) => grid.set(d.x, d.y, Tile.Door));
  }

  const level: Level = {
    number: n,
    world: Math.ceil(n / 10),
    indexInWorld: (n - 1) % 10,
    seed,
    spec,
    grid,
    start,
    exit,
    coins: [],
    keys,
    doors,
    goldKey: null,
    chests: [],
    tunnels: [],
    timed: [],
    patrollers: [],
    parTime: 0,
    metrics: { cells: 0, walkable: 0, junctions: 0, deadEnds: 0, solutionLength: 0, decisions: 0, obstacles: 0, keys: 0, difficulty: 0 },
    tip: LEVEL_TIPS[n],
  };

  const deadEndTiles = () => {
    const out: Point[] = [];
    grid.forEach((x, y) => {
      if (grid.isWalkable(x, y) && grid.get(x, y) !== Tile.Door && grid.degree(x, y) === 1 && !ctx.reserved.has(pid({ x, y }, w))) out.push({ x, y });
    });
    return out;
  };

  // 4) Túneis mágicos: pares de becos na mesma região de portas. São desvios
  // divertidos (levam a moedas escondidas), sem encurtar demais a solução.
  const baseLen = solve(level)?.trail.length ?? 0;
  for (let t = 0; t < spec.tunnels; t++) {
    const ends = rng.shuffle(deadEndTiles());
    let best: { a: Point; b: Point; score: number } | null = null;
    let tries = 0;
    for (const a of ends.slice(0, 10)) {
      const da = bfs(grid, a);
      for (const b of ends) {
        if (a === b || region[pid(a, w)] !== region[pid(b, w)] || tries > 60) continue;
        const walk = da[pid(b, w)];
        if (walk < 6) continue;
        tries++;
        level.tunnels.push({ a, b, color: t });
        const len = solve(level)?.trail.length ?? 0;
        level.tunnels.pop();
        if (len < baseLen * 0.85) continue;
        const score = walk + rng.next() * 4;
        if (!best || score > best.score) best = { a, b, score };
      }
    }
    if (!best) break;
    const pair: TunnelPair = { a: best.a, b: best.b, color: t };
    level.tunnels.push(pair);
    ctx.reserved.add(pid(best.a, w)).add(pid(best.b, w));
  }

  // 5) Gelo em "manchas"; cada mancha é validada (sem travar a fase).
  if (spec.iceRatio > 0) {
    let walkable = 0;
    grid.forEach((x, y) => grid.isWalkable(x, y) && walkable++);
    const target = Math.round(walkable * spec.iceRatio);
    let iced = 0;
    for (let tries = 0; tries < 80 && iced < target; tries++) {
      const seedTile = fromId(rng.int(0, w * grid.height - 1), w);
      if (grid.get(seedTile.x, seedTile.y) !== Tile.Floor || ctx.reserved.has(pid(seedTile, w))) continue;
      const size = rng.int(4, 10);
      const patch: Point[] = [];
      const q = [seedTile];
      const seen = new Set([pid(seedTile, w)]);
      for (let i = 0; i < q.length && patch.length < size; i++) {
        const p = q[i];
        if (grid.get(p.x, p.y) !== Tile.Floor || ctx.reserved.has(pid(p, w))) continue;
        patch.push(p);
        for (const d of DIRS) {
          const np = { x: p.x + DELTA[d].x, y: p.y + DELTA[d].y };
          if (!seen.has(pid(np, w))) {
            seen.add(pid(np, w));
            q.push(np);
          }
        }
      }
      patch.forEach((p) => grid.set(p.x, p.y, Tile.Ice));
      if (!solve(level) || findSoftlock(level)) {
        patch.forEach((p) => grid.set(p.x, p.y, Tile.Floor));
        continue;
      }
      iced += patch.length;
    }
  }

  // 6) Solução atual: base para obstáculos temporizados e patrulheiros.
  let sol = solve(level);
  if (!sol) return null;
  const onPath = new Set(sol.trail.map((p) => pid(p, w)));

  // Obstáculos temporizados em corredores retos (metade no caminho principal).
  const corridor = (p: Point) => {
    if (grid.get(p.x, p.y) !== Tile.Floor && grid.get(p.x, p.y) !== Tile.Bridge) return false;
    const h = grid.isWalkable(p.x - 1, p.y) && grid.isWalkable(p.x + 1, p.y) && !grid.isWalkable(p.x, p.y - 1) && !grid.isWalkable(p.x, p.y + 1);
    const v = grid.isWalkable(p.x, p.y - 1) && grid.isWalkable(p.x, p.y + 1) && !grid.isWalkable(p.x - 1, p.y) && !grid.isWalkable(p.x + 1, p.y);
    return h || v;
  };
  const nearTimed = (p: Point) => level.timed.some((t) => Math.abs(t.x - p.x) + Math.abs(t.y - p.y) < 3);
  const nearIce = (p: Point) => DIRS.some((d) => grid.get(p.x + DELTA[d].x, p.y + DELTA[d].y) === Tile.Ice);
  const timedCandidates = rng.shuffle(sol.trail.filter((p) => corridor(p) && !ctx.reserved.has(pid(p, w)) && !nearIce(p)));
  const offPathCandidates: Point[] = [];
  grid.forEach((x, y) => {
    const p = { x, y };
    if (corridor(p) && !onPath.has(pid(p, w)) && !ctx.reserved.has(pid(p, w)) && !nearIce(p)) offPathCandidates.push(p);
  });
  rng.shuffle(offPathCandidates);
  for (let i = 0; i < spec.timed; i++) {
    const pool = i % 2 === 0 ? timedCandidates : offPathCandidates.length ? offPathCandidates : timedCandidates;
    const p = pool.find((c) => !nearTimed(c) && !ctx.reserved.has(pid(c, w)));
    if (!p) break;
    const tt: TimedTile = { x: p.x, y: p.y, period: rng.int(2600, 3400), openFraction: 0.55, offset: rng.int(0, 3000) };
    level.timed.push(tt);
    ctx.reserved.add(pid(p, w));
  }

  // 7) Patrulheiros: andam em corredores FORA do caminho necessário.
  const patrolTiles = new Set<number>();
  for (let i = 0; i < spec.patrollers; i++) {
    const options: Point[] = [];
    grid.forEach((x, y) => {
      const id = pid({ x, y }, w);
      if ((grid.get(x, y) === Tile.Floor || grid.get(x, y) === Tile.Bridge) && !onPath.has(id) && !ctx.reserved.has(id) && !patrolTiles.has(id) && grid.degree(x, y) === 2)
        options.push({ x, y });
    });
    rng.shuffle(options);
    let made: Patroller | null = null;
    for (const seedTile of options.slice(0, 30)) {
      const chain: Point[] = [seedTile];
      const inChain = new Set([pid(seedTile, w)]);
      for (const dirEnd of [0, 1]) {
        for (let steps = 0; steps < 3; steps++) {
          const end = dirEnd === 0 ? chain[chain.length - 1] : chain[0];
          const next = grid
            .neighbors(end.x, end.y)
            .find((n) => {
              const id = pid(n, w);
              const t = grid.get(n.x, n.y);
              return !inChain.has(id) && !onPath.has(id) && !ctx.reserved.has(id) && !patrolTiles.has(id) && (t === Tile.Floor || t === Tile.Bridge) && grid.degree(n.x, n.y) <= 2;
            });
          if (!next) break;
          inChain.add(pid(next, w));
          if (dirEnd === 0) chain.push(next);
          else chain.unshift(next);
        }
      }
      if (chain.length >= 3 && !isCut(grid, start, new Set([...patrolTiles, ...chain.map((c) => pid(c, w))]))) {
        made = { path: chain, stepMs: rng.int(420, 560) };
        break;
      }
    }
    if (!made) break;
    made.path.forEach((p) => patrolTiles.add(pid(p, w)));
    level.patrollers.push(made);
  }
  patrolTiles.forEach((id) => ctx.reserved.add(id));

  // Tiles alcançáveis sem passar por patrulheiros (itens só vão para lá).
  const safeReach = reachableTiles(level, { blocked: patrolTiles });
  const timedIds = new Set(level.timed.map((t) => pid(t, w)));
  const freeSpot = (p: Point) => {
    const id = pid(p, w);
    const t = grid.get(p.x, p.y);
    return safeReach.has(id) && !ctx.reserved.has(id) && !timedIds.has(id) && (t === Tile.Floor || t === Tile.Bridge || t === Tile.Ice);
  };

  // 8) Baús e chave dourada (objetivo secundário).
  if (spec.chests > 0) {
    const ends = rng.shuffle(deadEndTiles().filter(freeSpot));
    const spots = ends.length >= spec.chests + 1 ? ends : rng.shuffle([...safeReach].map((id) => fromId(id, w)).filter(freeSpot));
    if (spots.length < spec.chests + 1) return null;
    level.goldKey = spots[0];
    ctx.reserved.add(pid(spots[0], w));
    const dk = bfs(grid, spots[0]);
    const rest = spots.slice(1).sort((a, b) => dk[pid(b, w)] - dk[pid(a, w)]);
    for (let c = 0; c < spec.chests; c++) {
      level.chests.push(rest[c]);
      ctx.reserved.add(pid(rest[c], w));
    }
  }

  // 9) Moedas: becos sem saída (recompensam a exploração) + algumas no caminho.
  const ends = rng.shuffle(deadEndTiles().filter(freeSpot));
  const pathSpots = rng.shuffle(sol.trail.filter(freeSpot));
  const others = rng.shuffle([...safeReach].map((id) => fromId(id, w)).filter(freeSpot));
  const pools = [pathSpots, ends, ends, others];
  for (let c = 0; level.coins.length < spec.coins && c < spec.coins * 6; c++) {
    const pool = pools[c % pools.length];
    const p = pool.find((q) => !ctx.reserved.has(pid(q, w)) && !level.coins.some((k) => Math.abs(k.x - q.x) + Math.abs(k.y - q.y) < 2));
    if (!p) continue;
    level.coins.push(p);
    ctx.reserved.add(pid(p, w));
  }

  // 10) Validação final e métricas.
  sol = solve(level);
  if (!sol) return null;
  if (findSoftlock(level)) return null;
  level.metrics = computeMetrics(level, sol.trail);
  level.parTime = Math.round(12 + sol.trail.length * 0.5 + level.doors.length * 5 + level.timed.length * 2 + level.coins.length * 1.5);
  return level;
}

const cache = new Map<number, Level>();

/** Gera a fase sem usar cache (usado nos testes de determinismo). */
export function generateLevel(n: number): Level {
  for (let attempt = 0; attempt < 60; attempt++) {
    const lvl = tryBuild(n, attempt);
    if (lvl) return lvl;
  }
  throw new Error(`Não foi possível gerar a fase ${n}`);
}

/** Constrói a fase `n` (1..100) de forma determinística. */
export function buildLevel(n: number): Level {
  const cached = cache.get(n);
  if (cached) return cached;
  if (!Number.isInteger(n) || n < 1 || n > TOTAL_LEVELS) throw new Error(`Fase inválida: ${n}`);
  const lvl = generateLevel(n);
  cache.set(n, lvl);
  return lvl;
}

export const TOTAL_LEVELS = 100;
