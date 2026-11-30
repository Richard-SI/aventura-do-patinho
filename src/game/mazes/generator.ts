import { Rng } from './rng';
import { Tile, TileGrid } from './grid';
import { buildMask, type MaskName } from './masks';

export interface MazeGenOptions {
  cols: number;
  rows: number;
  seed: number;
  /**
   * 0 = Prim (muitas ramificações curtas), 1 = Recursive Backtracking puro
   * (corredores longos e sinuosos). Valores intermediários misturam os dois.
   */
  backtrackBias: number;
  /** 0..1: chance de continuar na mesma direção (corredores mais retos). */
  straightness: number;
  /** 0..1: fração de becos sem saída removidos (cria caminhos alternativos). */
  braid: number;
  mask?: MaskName;
}

export interface CellMaze {
  cols: number;
  rows: number;
  /** Células válidas (máscara). */
  active: boolean[];
  grid: TileGrid;
}

const CDIRS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

export const cellToTile = (c: number) => c * 2 + 1;

/**
 * Gera um labirinto "perfeito" (árvore geradora) com o algoritmo Growing Tree,
 * que generaliza o Recursive Backtracking. Como é uma árvore geradora sobre
 * todas as células ativas e a máscara é conexa, existe exatamente um caminho
 * entre quaisquer duas células — logo sempre existe solução. O "braid" apenas
 * abre paredes extras, o que nunca remove caminhos.
 */
export function generateMaze(opts: MazeGenOptions): CellMaze {
  const { cols, rows } = opts;
  const rng = new Rng(opts.seed);
  const active = opts.mask ? buildMask(opts.mask, cols, rows) : new Array(cols * rows).fill(true);
  const grid = new TileGrid(cols * 2 + 1, rows * 2 + 1, Tile.Wall);
  const visited = new Uint8Array(cols * rows);

  const activeCells: number[] = [];
  active.forEach((a, i) => a && activeCells.push(i));
  const startCell = rng.pick(activeCells);

  const lastDir = new Int8Array(cols * rows).fill(-1);
  const list: number[] = [startCell];
  visited[startCell] = 1;
  grid.set(cellToTile(startCell % cols), cellToTile((startCell / cols) | 0), Tile.Floor);

  while (list.length) {
    const idx = rng.next() < opts.backtrackBias ? list.length - 1 : rng.int(0, list.length - 1);
    const c = list[idx];
    const cx = c % cols;
    const cy = (c / cols) | 0;

    const options: number[] = [];
    for (let d = 0; d < 4; d++) {
      const nx = cx + CDIRS[d].x;
      const ny = cy + CDIRS[d].y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const n = ny * cols + nx;
      if (!active[n] || visited[n]) continue;
      options.push(d);
    }
    if (!options.length) {
      list.splice(idx, 1);
      continue;
    }
    let d = rng.pick(options);
    if (lastDir[c] >= 0 && options.includes(lastDir[c]) && rng.chance(opts.straightness)) d = lastDir[c];
    const nx = cx + CDIRS[d].x;
    const ny = cy + CDIRS[d].y;
    const n = ny * cols + nx;
    visited[n] = 1;
    lastDir[n] = d;
    grid.set(cellToTile(cx) + CDIRS[d].x, cellToTile(cy) + CDIRS[d].y, Tile.Floor);
    grid.set(cellToTile(nx), cellToTile(ny), Tile.Floor);
    list.push(n);
  }

  if (opts.braid > 0) braid(grid, cols, rows, active, opts.braid, rng);
  return { cols, rows, active, grid };
}

function cellDegree(grid: TileGrid, cx: number, cy: number) {
  let d = 0;
  for (const dir of CDIRS) if (grid.get(cellToTile(cx) + dir.x, cellToTile(cy) + dir.y) !== Tile.Wall) d++;
  return d;
}

/** Remove becos sem saída abrindo uma parede (preferindo ligar a outro beco). */
function braid(grid: TileGrid, cols: number, rows: number, active: boolean[], ratio: number, rng: Rng) {
  const deadEnds: number[] = [];
  for (let i = 0; i < cols * rows; i++) {
    if (active[i] && cellDegree(grid, i % cols, (i / cols) | 0) === 1) deadEnds.push(i);
  }
  rng.shuffle(deadEnds);
  const toRemove = Math.round(deadEnds.length * ratio);
  let removed = 0;
  for (const c of deadEnds) {
    if (removed >= toRemove) break;
    const cx = c % cols;
    const cy = (c / cols) | 0;
    if (cellDegree(grid, cx, cy) !== 1) continue;
    const candidates: { d: number; score: number }[] = [];
    for (let d = 0; d < 4; d++) {
      const nx = cx + CDIRS[d].x;
      const ny = cy + CDIRS[d].y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !active[ny * cols + nx]) continue;
      if (grid.get(cellToTile(cx) + CDIRS[d].x, cellToTile(cy) + CDIRS[d].y) !== Tile.Wall) continue;
      candidates.push({ d, score: (cellDegree(grid, nx, ny) === 1 ? 2 : 0) + rng.next() });
    }
    if (!candidates.length) continue;
    candidates.sort((a, b) => b.score - a.score);
    const d = candidates[0].d;
    grid.set(cellToTile(cx) + CDIRS[d].x, cellToTile(cy) + CDIRS[d].y, Tile.Floor);
    removed++;
  }
}
