import { detectStore, type KeyValueStore } from './storage';

export const SAVE_KEY = 'aventura-do-patinho:save';
export const SAVE_VERSION = 1;

export interface LevelRecord {
  stars: number;
  bestTimeMs: number;
  completedAt: number;
  plays: number;
  allCoins: boolean;
}

export type ControlScheme = 'dpad' | 'joystick';
export type ControlSize = 'p' | 'm' | 'g';

export interface Settings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  musicOn: boolean;
  sfxOn: boolean;
  controlScheme: ControlScheme;
  controlSize: ControlSize;
  /** Patinho corre até a próxima curva ao deslizar o dedo. */
  swipeRuns: boolean;
  vibration: boolean;
  /** Mostra o caminho já percorrido (pegadinhas). */
  footprints: boolean;
  /** Mostra o cronômetro (desligado = modo sem pressão total). */
  showTimer: boolean;
}

export interface SaveData {
  version: number;
  /** Maior fase liberada (1..100). */
  unlocked: number;
  /** Última fase jogada (para CONTINUAR). */
  lastPlayed: number;
  levels: Record<number, LevelRecord>;
  wallet: number;
  totalCoins: number;
  ownedSkins: string[];
  ownedHats: string[];
  skin: string;
  hat: string;
  medals: Record<string, number>;
  hintsUsed: number;
  playerName: string;
  settings: Settings;
  createdAt: number;
}

export const DEFAULT_SETTINGS: Settings = {
  masterVolume: 0.8,
  musicVolume: 0.45,
  sfxVolume: 0.9,
  musicOn: true,
  sfxOn: true,
  controlScheme: 'dpad',
  controlSize: 'g',
  swipeRuns: true,
  vibration: true,
  footprints: true,
  showTimer: true,
};

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    unlocked: 1,
    lastPlayed: 1,
    levels: {},
    wallet: 0,
    totalCoins: 0,
    ownedSkins: ['classico'],
    ownedHats: ['nenhum'],
    skin: 'classico',
    hat: 'nenhum',
    medals: {},
    hintsUsed: 0,
    playerName: '',
    settings: { ...DEFAULT_SETTINGS },
    createdAt: Date.now(),
  };
}

/** Garante que dados antigos/corrompidos virem um save válido. */
export function migrate(raw: unknown): SaveData {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<SaveData>;
  const num = (v: unknown, def: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
  const levels: Record<number, LevelRecord> = {};
  if (r.levels && typeof r.levels === 'object') {
    for (const [k, v] of Object.entries(r.levels)) {
      const n = Number(k);
      if (!Number.isInteger(n) || n < 1 || n > 100 || !v) continue;
      levels[n] = {
        stars: num(v.stars, 1, 1, 3),
        bestTimeMs: num(v.bestTimeMs, 0, 0, 1e9),
        completedAt: num(v.completedAt, Date.now(), 0, 1e15),
        plays: num(v.plays, 1, 1, 1e9),
        allCoins: !!v.allCoins,
      };
    }
  }
  const maxCompleted = Math.max(0, ...Object.keys(levels).map(Number));
  return {
    ...d,
    unlocked: Math.max(num(r.unlocked, 1, 1, 100), Math.min(100, maxCompleted + 1)),
    lastPlayed: num(r.lastPlayed, 1, 1, 100),
    levels,
    wallet: num(r.wallet, 0, 0, 1e9),
    totalCoins: num(r.totalCoins, 0, 0, 1e9),
    ownedSkins: Array.isArray(r.ownedSkins) ? [...new Set(['classico', ...r.ownedSkins.filter((s) => typeof s === 'string')])] : d.ownedSkins,
    ownedHats: Array.isArray(r.ownedHats) ? [...new Set(['nenhum', ...r.ownedHats.filter((s) => typeof s === 'string')])] : d.ownedHats,
    skin: typeof r.skin === 'string' ? r.skin : d.skin,
    hat: typeof r.hat === 'string' ? r.hat : d.hat,
    medals: r.medals && typeof r.medals === 'object' ? { ...r.medals } : {},
    hintsUsed: num(r.hintsUsed, 0, 0, 1e9),
    playerName: typeof r.playerName === 'string' ? r.playerName.slice(0, 24) : '',
    settings: { ...DEFAULT_SETTINGS, ...(r.settings && typeof r.settings === 'object' ? r.settings : {}) },
    createdAt: num(r.createdAt, Date.now(), 0, 1e15),
    version: SAVE_VERSION,
  };
}

export interface CompletionResult {
  firstTime: boolean;
  newBestStars: boolean;
  unlockedLevel: number | null;
  unlockedWorld: number | null;
  record: LevelRecord;
}

type Listener = (data: SaveData) => void;

/**
 * Progresso do jogador com salvamento automático a cada alteração.
 */
export class ProgressStore {
  private data: SaveData;
  private listeners = new Set<Listener>();

  constructor(private store: KeyValueStore = detectStore()) {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = this.store.getItem(SAVE_KEY);
      return raw ? migrate(JSON.parse(raw)) : defaultSave();
    } catch {
      return defaultSave();
    }
  }

  get(): Readonly<SaveData> {
    return this.data;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  save() {
    try {
      this.store.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      /* armazenamento cheio/bloqueado: o jogo continua em memória */
    }
    this.listeners.forEach((l) => l(this.data));
  }

  update(fn: (d: SaveData) => void) {
    fn(this.data);
    this.save();
  }

  isUnlocked(level: number) {
    return level >= 1 && level <= this.data.unlocked;
  }

  starsInWorld(world: number) {
    let s = 0;
    for (let n = (world - 1) * 10 + 1; n <= world * 10; n++) s += this.data.levels[n]?.stars ?? 0;
    return s;
  }

  totalStars() {
    return Object.values(this.data.levels).reduce((a, l) => a + l.stars, 0);
  }

  completedCount() {
    return Object.keys(this.data.levels).length;
  }

  /** Próxima fase para "CONTINUAR": a primeira não concluída, ou a última jogada. */
  continueLevel() {
    for (let n = 1; n <= this.data.unlocked; n++) if (!this.data.levels[n]) return n;
    return Math.min(100, this.data.lastPlayed);
  }

  markPlayed(level: number) {
    this.update((d) => (d.lastPlayed = level));
  }

  completeLevel(level: number, stars: number, timeMs: number, coins: number, allCoins: boolean): CompletionResult {
    const prev = this.data.levels[level];
    const record: LevelRecord = {
      stars: Math.max(prev?.stars ?? 0, stars),
      bestTimeMs: prev ? Math.min(prev.bestTimeMs || Infinity, timeMs) : timeMs,
      completedAt: prev?.completedAt ?? Date.now(),
      plays: (prev?.plays ?? 0) + 1,
      allCoins: (prev?.allCoins ?? false) || allCoins,
    };
    let unlockedLevel: number | null = null;
    let unlockedWorld: number | null = null;
    this.update((d) => {
      d.levels[level] = record;
      d.wallet += coins;
      d.totalCoins += coins;
      d.lastPlayed = Math.min(100, level + 1);
      if (level < 100 && d.unlocked < level + 1) {
        d.unlocked = level + 1;
        unlockedLevel = level + 1;
        if (level % 10 === 0) unlockedWorld = level / 10 + 1;
      }
    });
    return { firstTime: !prev, newBestStars: !prev || stars > prev.stars, unlockedLevel, unlockedWorld, record };
  }

  spend(amount: number): boolean {
    if (this.data.wallet < amount) return false;
    this.update((d) => (d.wallet -= amount));
    return true;
  }

  reset() {
    const settings = this.data.settings;
    this.data = defaultSave();
    this.data.settings = settings;
    this.save();
  }
}
