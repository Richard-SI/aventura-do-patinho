import type { MaskName } from '../mazes/masks';
import type { LevelSpec } from './types';

export interface WorldInfo {
  id: number;
  name: string;
  emoji: string;
  description: string;
  /** Mecânicas apresentadas (para a tela de seleção). */
  features: string[];
}

export const WORLDS: readonly WorldInfo[] = [
  { id: 1, name: 'Jardim dos Patinhos', emoji: '🌼', description: 'Caminhos fáceis para aprender a andar.', features: ['Setas', 'Moedas'] },
  { id: 2, name: 'Floresta Encantada', emoji: '🍄', description: 'Mais caminhos e becos sem saída.', features: ['Cruzamentos', 'Becos'] },
  { id: 3, name: 'Lago Azul', emoji: '💧', description: 'Ilhas ligadas por pontes de madeira.', features: ['Água', 'Pontes', 'Ilhas'] },
  { id: 4, name: 'Montanhas Mágicas', emoji: '⛰️', description: 'Muitas bifurcações nas montanhas.', features: ['Bifurcações', 'Rotas'] },
  { id: 5, name: 'Castelo dos Patinhos', emoji: '🏰', description: 'Ache as chaves para abrir as portas!', features: ['Chaves', 'Portas'] },
  { id: 6, name: 'Caverna Misteriosa', emoji: '🔮', description: 'Túneis mágicos e cogumelos saltitantes.', features: ['Túneis', 'Obstáculos'] },
  { id: 7, name: 'Ilha dos Tesouros', emoji: '🏝️', description: 'Chaves, portas e baús cheios de moedas.', features: ['Baús', 'Chaves', 'Portas'] },
  { id: 8, name: 'Floresta Congelada', emoji: '❄️', description: 'Cuidado: o gelo escorrega!', features: ['Gelo', 'Bonecos de neve', 'Pinguins'] },
  { id: 9, name: 'Reino das Nuvens', emoji: '☁️', description: 'Nuvens que aparecem e somem no céu.', features: ['Plataformas', 'Arco-íris'] },
  { id: 10, name: 'O Grande Desafio', emoji: '🏆', description: 'Tudo junto na aventura final!', features: ['Tudo!'] },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpi = (a: number, b: number, t: number) => Math.round(lerp(a, b, t));

const base = (o: Partial<LevelSpec>): LevelSpec => ({
  cols: 4,
  rows: 5,
  backtrackBias: 1,
  straightness: 0.3,
  braid: 0,
  coins: 2,
  doors: 0,
  chests: 0,
  tunnels: 0,
  iceRatio: 0,
  timed: 0,
  patrollers: 0,
  islands: false,
  exitFar: 1,
  ...o,
});

/** Formatos especiais (última fase de cada mundo + desafios do mundo 10). */
const SPECIAL_MASKS: Record<number, MaskName> = {
  10: 'heart',
  20: 'circle',
  30: 'ring',
  40: 'diamond',
  50: 'cross',
  60: 'circle',
  70: 'heart',
  80: 'star',
  90: 'cloud',
  94: 'diamond',
  97: 'heart',
  98: 'cloud',
  100: 'duck',
};

const W1_SIZES: [number, number][] = [
  [2, 3], [3, 3], [3, 4], [3, 4], [4, 4], [4, 5], [4, 5], [4, 6], [5, 6], [6, 6],
];

/**
 * Parâmetros de cada uma das 100 fases. A dificuldade cresce em várias
 * dimensões ao mesmo tempo (tamanho, ramificações, becos, distância,
 * obstáculos, chaves), e não apenas no tamanho do mapa.
 */
export function levelSpec(n: number): LevelSpec {
  const world = Math.ceil(n / 10);
  const i = (n - 1) % 10;
  const t = i / 9;
  let s: LevelSpec;
  switch (world) {
    case 1: {
      const [c, r] = W1_SIZES[i];
      s = base({ cols: c, rows: r, backtrackBias: 1, straightness: lerp(0.75, 0.4, t), coins: lerpi(1, 3, t), exitFar: lerp(0.85, 1, t) });
      break;
    }
    case 2:
      s = base({ cols: lerpi(5, 6, t), rows: lerpi(6, 9, t), backtrackBias: lerp(0.85, 0.65, t), straightness: lerp(0.4, 0.25, t), braid: lerp(0.12, 0.28, t), coins: lerpi(3, 5, t) });
      break;
    case 3:
      s = base({ cols: lerpi(6, 7, t), rows: lerpi(8, 10, t), backtrackBias: 0.75, straightness: 0.3, braid: lerp(0.2, 0.35, t), coins: lerpi(4, 6, t), islands: true });
      break;
    case 4:
      s = base({ cols: lerpi(7, 8, t), rows: lerpi(10, 12, t), backtrackBias: lerp(0.5, 0.25, t), straightness: 0.15, braid: lerp(0.15, 0.25, t), coins: lerpi(5, 7, t) });
      break;
    case 5:
      s = base({ cols: lerpi(7, 8, t), rows: lerpi(9, 12, t), backtrackBias: 0.8, straightness: 0.3, braid: 0.04, coins: lerpi(5, 7, t), doors: i < 5 ? 1 : 2 });
      break;
    case 6:
      s = base({ cols: lerpi(8, 9, t), rows: lerpi(11, 13, t), backtrackBias: 0.9, straightness: 0.45, braid: 0.06, coins: lerpi(6, 8, t), tunnels: i < 4 ? 1 : 2, timed: i === 0 ? 0 : lerpi(1, 4, t) });
      break;
    case 7:
      s = base({ cols: lerpi(8, 9, t), rows: lerpi(11, 13, t), backtrackBias: 0.6, straightness: 0.25, braid: 0.06, coins: lerpi(6, 8, t), doors: i < 3 ? 1 : i < 7 ? 2 : 3, chests: i < 5 ? 1 : 2 });
      break;
    case 8:
      s = base({ cols: lerpi(8, 10, t), rows: lerpi(12, 14, t), backtrackBias: 0.6, straightness: 0.35, braid: 0.2, coins: lerpi(6, 8, t), iceRatio: lerp(0.1, 0.24, t), timed: i < 3 ? 0 : lerpi(1, 3, t), patrollers: i < 2 ? 0 : i < 6 ? 1 : 2 });
      break;
    case 9:
      s = base({ cols: lerpi(9, 11, t), rows: lerpi(13, 16, t), backtrackBias: 0.55, straightness: 0.3, braid: 0.22, coins: lerpi(7, 9, t), islands: true, timed: lerpi(2, 5, t), patrollers: i < 2 ? 1 : lerpi(1, 3, t), tunnels: i >= 5 ? 1 : 0 });
      break;
    default: {
      // Mundo 10: cada fase combina mecânicas diferentes.
      const size = { cols: lerpi(10, 12, t), rows: lerpi(14, 17, t), coins: lerpi(8, 12, t) };
      const combos: Partial<LevelSpec>[] = [
        { doors: 2, timed: 3, braid: 0.06 },
        { doors: 1, iceRatio: 0.18, braid: 0.15 },
        { tunnels: 2, patrollers: 2, braid: 0.25 },
        { islands: true, doors: 2, braid: 0.06 },
        { iceRatio: 0.2, tunnels: 1, timed: 3, braid: 0.2 },
        { doors: 2, chests: 2, patrollers: 2, braid: 0.15 },
        { doors: 2, iceRatio: 0.15, timed: 2, patrollers: 1, braid: 0.15 },
        { islands: true, timed: 5, patrollers: 2, doors: 1, braid: 0.15 },
        { doors: 3, chests: 2, tunnels: 2, iceRatio: 0.15, timed: 3, patrollers: 2, braid: 0.14 },
        { doors: 2, chests: 3, tunnels: 1, iceRatio: 0.1, timed: 2, patrollers: 1, braid: 0.16 },
      ];
      s = base({ ...size, backtrackBias: lerp(0.7, 0.5, t), straightness: 0.3, ...combos[i] });
    }
  }
  const mask = SPECIAL_MASKS[n];
  if (mask) {
    s.mask = mask;
    // Formatos especiais perdem células nos cantos: compensamos com um mapa um pouco maior.
    const grow = mask === 'rect' ? 0 : 2;
    s.cols += grow;
    s.rows += grow;
  }
  return s;
}

/** Dicas curtas mostradas no começo de fases que apresentam algo novo. */
export const LEVEL_TIPS: Record<number, string> = {
  1: 'Use as setas para levar o patinho até o ninho!',
  2: 'Pegue as moedas brilhantes pelo caminho! 🪙',
  4: 'Deslize o dedo na tela: o patinho corre até a próxima curva!',
  11: 'Alguns caminhos não têm saída. Se errar, é só voltar!',
  21: 'Atravesse as pontes de madeira para ir de uma ilha a outra.',
  31: 'Muitos caminhos! Use a lâmpada se precisar de uma dica. 💡',
  41: 'Pegue a chave para abrir a porta da mesma cor! 🗝️',
  51: 'Entre num túnel para sair no outro da mesma cor!',
  52: 'Os cogumelos sobem e descem. Espere eles baixarem!',
  61: 'A chave dourada abre os baús do tesouro! 💰',
  71: 'No gelo o patinho escorrega até bater em algo! ❄️',
  73: 'Desvie dos pinguins que passeiam por aí! 🐧',
  81: 'As nuvenzinhas aparecem e somem. Espere a nuvem voltar!',
  91: 'O Grande Desafio! Use tudo o que aprendeu! 🏆',
  100: 'A última fase! Leve o patinho para a grande festa! 🎉',
};
