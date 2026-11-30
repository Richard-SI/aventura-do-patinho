import type { Point, TileGrid } from '../mazes/grid';
import type { MaskName } from '../mazes/masks';

export type KeyColor = 'red' | 'blue' | 'green' | 'purple';
export const KEY_COLORS: readonly KeyColor[] = ['red', 'blue', 'green', 'purple'];
export const keyBit = (c: KeyColor) => 1 << KEY_COLORS.indexOf(c);
/** Bit da chave dourada (abre baús, opcional). */
export const GOLD_BIT = 1 << 4;

export interface KeyItem extends Point {
  color: KeyColor;
}
export interface DoorItem extends Point {
  color: KeyColor;
}
export interface TunnelPair {
  a: Point;
  b: Point;
  color: number;
}
/** Obstáculo/plataforma que abre e fecha periodicamente (nunca prende o jogador para sempre). */
export interface TimedTile extends Point {
  period: number;
  /** Fração do período em que fica ABERTO (passável). */
  openFraction: number;
  offset: number;
}
export interface Patroller {
  path: Point[];
  /** Milissegundos por tile. */
  stepMs: number;
}

export interface LevelSpec {
  cols: number;
  rows: number;
  backtrackBias: number;
  straightness: number;
  braid: number;
  mask?: MaskName;
  coins: number;
  doors: number;
  chests: number;
  tunnels: number;
  iceRatio: number;
  timed: number;
  patrollers: number;
  /** Transforma o mapa em ilhas ligadas por pontes (Lago / Nuvens). */
  islands: boolean;
  /** Distância relativa da saída (1 = mais longe possível). */
  exitFar: number;
}

export interface LevelMetrics {
  cells: number;
  walkable: number;
  junctions: number;
  deadEnds: number;
  solutionLength: number;
  decisions: number;
  obstacles: number;
  keys: number;
  difficulty: number;
}

export interface Level {
  number: number;
  world: number;
  indexInWorld: number;
  seed: number;
  spec: LevelSpec;
  grid: TileGrid;
  start: Point;
  exit: Point;
  coins: Point[];
  keys: KeyItem[];
  doors: DoorItem[];
  goldKey: Point | null;
  chests: Point[];
  tunnels: TunnelPair[];
  timed: TimedTile[];
  patrollers: Patroller[];
  /** Tempo (s) para ganhar a 3ª estrela — generoso de propósito. */
  parTime: number;
  metrics: LevelMetrics;
  tip?: string;
}
