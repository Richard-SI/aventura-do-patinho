import type { Dir, Point } from '../mazes/grid';
import { GOLD_BIT, type Level } from '../levels/types';
import { applyMove, type MoveEvent, type MoveOutcome, type MoveState } from './rules';
import { hintPath } from './solver';

/** Momento em que um obstáculo temporizado está aberto. */
export function timedOpenAt(t: { period: number; openFraction: number; offset: number }, timeMs: number) {
  const phase = (((timeMs + t.offset) % t.period) + t.period) % t.period;
  return phase < t.period * t.openFraction;
}

export type SessionEvent =
  | MoveEvent
  | { type: 'coin'; index: number; x: number; y: number }
  | { type: 'chest'; index: number; x: number; y: number; coins: number }
  | { type: 'chestLocked'; index: number }
  | { type: 'bump'; reason: string; door?: number }
  | { type: 'win' };

export const CHEST_COINS = 5;

/**
 * Estado de uma partida em andamento, independente de renderização (Phaser).
 * Isso permite testar todas as regras sem abrir o jogo.
 */
export class GameSession {
  state: MoveState;
  facing: Dir = 'right';
  readonly coinsTaken = new Set<number>();
  readonly chestsOpened = new Set<number>();
  readonly doorsOpened = new Set<number>();
  readonly keysTaken = new Set<number>();
  goldKeyTaken = false;
  finished = false;
  elapsedMs = 0;
  hintsUsed = 0;
  moves = 0;
  bumps = 0;
  /** Tile que o patinho ocupa — um obstáculo temporizado nunca fecha sobre ele. */
  private occupied = -1;

  constructor(readonly level: Level) {
    this.state = { x: level.start.x, y: level.start.y, keys: 0 };
    this.occupied = this.tileId(level.start);
  }

  private tileId(p: Point) {
    return p.y * this.level.grid.width + p.x;
  }

  isTimedOpen(x: number, y: number, timeMs = this.elapsedMs) {
    const t = this.level.timed.find((q) => q.x === x && q.y === y);
    if (!t) return true;
    if (this.tileId({ x, y }) === this.occupied) return true;
    return timedOpenAt(t, timeMs);
  }

  get coinsCollected() {
    return this.coinsTaken.size + this.chestsOpened.size * CHEST_COINS;
  }

  get totalCollectibles() {
    return this.level.coins.length + this.level.chests.length;
  }

  get collectedAll() {
    return this.coinsTaken.size === this.level.coins.length && this.chestsOpened.size === this.level.chests.length;
  }

  tick(dtMs: number) {
    if (!this.finished) this.elapsedMs += dtMs;
  }

  /** Tenta mover o patinho. Retorna eventos para animação/sons. */
  move(dir: Dir): { outcome: MoveOutcome; events: SessionEvent[] } {
    if (this.finished) return { outcome: { moved: false, state: this.state, events: [] }, events: [] };
    this.facing = dir;
    const outcome = applyMove(this.level, this.state, dir, { isTimedOpen: (x, y) => this.isTimedOpen(x, y) });
    const events: SessionEvent[] = [];
    if (!outcome.moved) {
      this.bumps++;
      events.push({ type: 'bump', reason: outcome.blocked ?? 'wall', door: outcome.blockedDoor });
      return { outcome, events };
    }
    this.moves++;
    for (const e of outcome.events) {
      events.push(e);
      if (e.type === 'key') this.keysTaken.add(e.index);
      if (e.type === 'goldKey') this.goldKeyTaken = true;
      if (e.type === 'door') this.doorsOpened.add(e.index);
      if (e.type === 'step') {
        const ci = this.level.coins.findIndex((c) => c.x === e.x && c.y === e.y);
        if (ci >= 0 && !this.coinsTaken.has(ci)) {
          this.coinsTaken.add(ci);
          events.push({ type: 'coin', index: ci, x: e.x, y: e.y });
        }
        const hi = this.level.chests.findIndex((c) => c.x === e.x && c.y === e.y);
        if (hi >= 0 && !this.chestsOpened.has(hi)) {
          if (outcome.state.keys & GOLD_BIT || this.state.keys & GOLD_BIT) {
            this.chestsOpened.add(hi);
            events.push({ type: 'chest', index: hi, x: e.x, y: e.y, coins: CHEST_COINS });
          } else events.push({ type: 'chestLocked', index: hi });
        }
      }
      if (e.type === 'exit') {
        this.finished = true;
        events.push({ type: 'win' });
      }
    }
    this.state = outcome.state;
    this.occupied = this.tileId(this.state);
    return { outcome, events };
  }

  /** Empurra o patinho de volta (encontro com patrulheiro). */
  pushTo(p: Point) {
    this.state = { ...this.state, x: p.x, y: p.y };
    this.occupied = this.tileId(p);
  }

  hint(maxTiles = 7): Point[] {
    this.hintsUsed++;
    return hintPath(this.level, this.state, maxTiles);
  }
}

/** Estrelas: 1 por concluir, +1 por pegar todas as moedas/baús, +1 por terminar dentro do tempo (generoso). */
export function computeStars(level: Level, s: { collectedAll: boolean; elapsedMs: number }) {
  let stars = 1;
  if (s.collectedAll) stars++;
  if (s.elapsedMs / 1000 <= level.parTime) stars++;
  return stars;
}
