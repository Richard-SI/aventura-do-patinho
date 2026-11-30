import type { SaveData } from '../storage/progress';

export interface MedalDef {
  id: string;
  name: string;
  description: string;
  emoji: string;
  check: (d: SaveData, ctx: MedalContext) => boolean;
}

export interface MedalContext {
  lastLevel?: number;
  lastStars?: number;
  lastHints?: number;
  lastTimeMs?: number;
  lastPar?: number;
}

const worldDone = (d: SaveData, w: number) => {
  for (let n = (w - 1) * 10 + 1; n <= w * 10; n++) if (!d.levels[n]) return false;
  return true;
};
const worldPerfect = (d: SaveData, w: number) => {
  for (let n = (w - 1) * 10 + 1; n <= w * 10; n++) if ((d.levels[n]?.stars ?? 0) < 3) return false;
  return true;
};
const totalStars = (d: SaveData) => Object.values(d.levels).reduce((a, l) => a + l.stars, 0);

const WORLD_MEDALS: [string, string][] = [
  ['🌼', 'Jardineiro'],
  ['🍄', 'Explorador da Floresta'],
  ['💧', 'Marinheiro'],
  ['⛰️', 'Alpinista'],
  ['🏰', 'Guardião do Castelo'],
  ['🔮', 'Desbravador de Cavernas'],
  ['🏝️', 'Caçador de Tesouros'],
  ['❄️', 'Patinador'],
  ['☁️', 'Rei das Nuvens'],
  ['🏆', 'Grande Campeão'],
];

export const MEDALS: readonly MedalDef[] = [
  { id: 'primeiro-passo', name: 'Primeiro Passo', description: 'Concluiu a primeira fase', emoji: '🐣', check: (d) => !!d.levels[1] },
  ...WORLD_MEDALS.map(([emoji, name], i): MedalDef => ({
    id: `mundo-${i + 1}`,
    name,
    description: `Concluiu o mundo ${i + 1}`,
    emoji,
    check: (d) => worldDone(d, i + 1),
  })),
  { id: 'perfeito', name: 'Tudo Perfeito', description: '3 estrelas em todas as fases de um mundo', emoji: '🌟', check: (d) => [...Array(10).keys()].some((w) => worldPerfect(d, w + 1)) },
  { id: 'sozinho', name: 'Sem Ajuda', description: 'Concluiu uma fase do mundo 3 em diante sem dicas', emoji: '🧠', check: (_d, c) => (c.lastLevel ?? 0) > 20 && c.lastHints === 0 },
  { id: 'veloz', name: 'Patinho Veloz', description: 'Terminou uma fase na metade do tempo', emoji: '⚡', check: (_d, c) => !!c.lastPar && !!c.lastTimeMs && c.lastTimeMs / 1000 <= c.lastPar / 2 },
  { id: 'moedas-100', name: 'Cofrinho', description: 'Juntou 100 moedas', emoji: '🪙', check: (d) => d.totalCoins >= 100 },
  { id: 'moedas-500', name: 'Tesouro Grande', description: 'Juntou 500 moedas', emoji: '💰', check: (d) => d.totalCoins >= 500 },
  { id: 'estrelas-50', name: 'Céu Estrelado', description: 'Conquistou 50 estrelas', emoji: '✨', check: (d) => totalStars(d) >= 50 },
  { id: 'estrelas-300', name: 'Constelação', description: 'Conquistou todas as 300 estrelas', emoji: '🌌', check: (d) => totalStars(d) >= 300 },
  { id: 'estiloso', name: 'Estiloso', description: 'Vestiu o patinho com um chapéu', emoji: '🎩', check: (d) => d.hat !== 'nenhum' },
];

/** Concede medalhas novas e devolve as recém-ganhas. */
export function awardMedals(d: SaveData, ctx: MedalContext = {}): MedalDef[] {
  const won: MedalDef[] = [];
  for (const m of MEDALS) {
    if (d.medals[m.id]) continue;
    if (m.check(d, ctx)) {
      d.medals[m.id] = Date.now();
      won.push(m);
    }
  }
  return won;
}
