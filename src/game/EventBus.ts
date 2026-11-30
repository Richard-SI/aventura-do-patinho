import type { Dir } from './mazes/grid';

/** Eventos trocados entre a interface (DOM) e o jogo (Phaser). */
export interface GameEvents {
  'input:dir': { dir: Dir; run?: boolean };
  'input:hold': { dir: Dir | null };
  'game:start': { level: number };
  'game:restart': void;
  'game:pause': { paused: boolean };
  'game:hint': void;
  'game:quack': void;
  'game:stop': void;
  'game:overview': { on: boolean };
  'layout:insets': Insets;
  'skin:changed': void;
  'hud:update': HudState;
  'hud:toast': { text: string; icon?: string };
  'game:won': WinInfo;
  'game:ready': { level: number };
}

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface HudState {
  level: number;
  coins: number;
  coinsTotal: number;
  keys: string[];
  goldKey: boolean;
  timeMs: number;
}

export interface WinInfo {
  level: number;
  stars: number;
  timeMs: number;
  coins: number;
  allCoins: boolean;
  hints: number;
  parTime: number;
}

type Handler<T> = (payload: T) => void;

class Bus {
  private map = new Map<string, Set<Handler<unknown>>>();

  on<K extends keyof GameEvents>(ev: K, fn: Handler<GameEvents[K]>): () => void {
    if (!this.map.has(ev)) this.map.set(ev, new Set());
    this.map.get(ev)!.add(fn as Handler<unknown>);
    return () => this.map.get(ev)?.delete(fn as Handler<unknown>);
  }

  emit<K extends keyof GameEvents>(ev: K, ...payload: GameEvents[K] extends void ? [] : [GameEvents[K]]) {
    this.map.get(ev)?.forEach((fn) => fn(payload[0]));
  }

  clear() {
    this.map.clear();
  }
}

export const bus = new Bus();
