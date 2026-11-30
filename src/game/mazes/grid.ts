/** Tipos de tile do mapa. O labirinto é uma grade de tiles (paredes ocupam tiles). */
export enum Tile {
  Wall = 0,
  Floor = 1,
  /** Água: intransponível, aparece no Lago Azul e como "vazio" nas nuvens. */
  Water = 2,
  /** Ponte sobre a água: passável. */
  Bridge = 3,
  /** Gelo: o patinho desliza até bater em algo. */
  Ice = 4,
  /** Porta colorida: precisa da chave da mesma cor. */
  Door = 5,
}

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];
export const DELTA: Record<Dir, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
export const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

export interface Point {
  x: number;
  y: number;
}

export const key = (x: number, y: number, w: number) => y * w + x;

export function samePoint(a: Point, b: Point) {
  return a.x === b.x && a.y === b.y;
}

export class TileGrid {
  readonly tiles: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
    fill: Tile = Tile.Wall,
  ) {
    this.tiles = new Uint8Array(width * height).fill(fill);
  }

  inBounds(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x: number, y: number): Tile {
    if (!this.inBounds(x, y)) return Tile.Wall;
    return this.tiles[y * this.width + x] as Tile;
  }

  set(x: number, y: number, t: Tile) {
    if (this.inBounds(x, y)) this.tiles[y * this.width + x] = t;
  }

  clone(): TileGrid {
    const g = new TileGrid(this.width, this.height);
    g.tiles.set(this.tiles);
    return g;
  }

  /** Tile em que o patinho pode estar (sem considerar portas/chaves). */
  isWalkable(x: number, y: number) {
    const t = this.get(x, y);
    return t === Tile.Floor || t === Tile.Bridge || t === Tile.Ice || t === Tile.Door;
  }

  /** Vizinhos caminháveis (portas incluídas). */
  neighbors(x: number, y: number): Point[] {
    const out: Point[] = [];
    for (const d of DIRS) {
      const nx = x + DELTA[d].x;
      const ny = y + DELTA[d].y;
      if (this.isWalkable(nx, ny)) out.push({ x: nx, y: ny });
    }
    return out;
  }

  degree(x: number, y: number) {
    return this.neighbors(x, y).length;
  }

  forEach(cb: (x: number, y: number, t: Tile) => void) {
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) cb(x, y, this.get(x, y));
  }
}
