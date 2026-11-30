/** Identidade visual de cada mundo (cores, decoração, obstáculos, música). */
export type WallStyle = 'hedge' | 'tree' | 'reed' | 'rock' | 'brick' | 'crystal' | 'palm' | 'snowtree' | 'cloudpuff' | 'gem';
export type Decor = 'flowers' | 'mushrooms' | 'lilies' | 'pebbles' | 'banners' | 'glow' | 'shells' | 'snow' | 'stars' | 'confetti';

export interface WorldTheme {
  skyTop: string;
  skyBottom: string;
  /** Moldura (borda) do tabuleiro. */
  frame: string;
  frameDark: string;
  floor: string;
  floorAlt: string;
  floorDot: string;
  wall: string;
  wallDark: string;
  wallLight: string;
  wallAccent: string;
  water: string;
  waterLight: string;
  bridge: string;
  ice: string;
  wallStyle: WallStyle;
  decor: Decor;
  timedKind: 'mushroom' | 'snowman' | 'cloud' | 'spring';
  critter: 'penguin' | 'bee' | 'frog';
  particles: 'petals' | 'leaves' | 'bubbles' | 'snow' | 'sparkles' | 'none';
  hills: string[];
  /** Escala musical (semitons) e andamento para a música do mundo. */
  music: { scale: number[]; root: number; bpm: number; wave: OscillatorType };
  /** Cor do texto/realce na interface. */
  accent: string;
}

export const THEMES: Record<number, WorldTheme> = {
  1: {
    skyTop: '#7DD3FC', skyBottom: '#E0F7FF', frame: '#86C06C', frameDark: '#4E8A3A',
    floor: '#C9F29B', floorAlt: '#BDEB8A', floorDot: '#A6DB73',
    wall: '#4CAF50', wallDark: '#2E7D32', wallLight: '#81C784', wallAccent: '#FFEB3B',
    water: '#4FC3F7', waterLight: '#B3E5FC', bridge: '#C68B59', ice: '#E3F2FD',
    wallStyle: 'hedge', decor: 'flowers', timedKind: 'spring', critter: 'frog', particles: 'petals',
    hills: ['#9BE07A', '#6CC24A'], music: { scale: [0, 2, 4, 7, 9], root: 60, bpm: 104, wave: 'triangle' }, accent: '#22C55E',
  },
  2: {
    skyTop: '#A7E3C8', skyBottom: '#EFFFF6', frame: '#6D8B4A', frameDark: '#3F5A2A',
    floor: '#D9F0B5', floorAlt: '#CDE8A3', floorDot: '#B7D98A',
    wall: '#2F7D4F', wallDark: '#1B5E36', wallLight: '#5FB37E', wallAccent: '#F06595',
    water: '#4FC3F7', waterLight: '#B3E5FC', bridge: '#B07A4F', ice: '#E3F2FD',
    wallStyle: 'tree', decor: 'mushrooms', timedKind: 'mushroom', critter: 'frog', particles: 'leaves',
    hills: ['#5FB37E', '#2F7D4F'], music: { scale: [0, 2, 3, 7, 9], root: 57, bpm: 96, wave: 'triangle' }, accent: '#16A34A',
  },
  3: {
    skyTop: '#60C5F1', skyBottom: '#D9F4FF', frame: '#E9D8A6', frameDark: '#B89B5E',
    floor: '#F6E7B0', floorAlt: '#EFDC9C', floorDot: '#E2CB82',
    wall: '#6CC04A', wallDark: '#3E8E2F', wallLight: '#A2E27E', wallAccent: '#FF8FA3',
    water: '#38BDF8', waterLight: '#BAE6FD', bridge: '#C68B59', ice: '#E3F2FD',
    wallStyle: 'reed', decor: 'lilies', timedKind: 'spring', critter: 'frog', particles: 'bubbles',
    hills: ['#7DD3FC', '#38BDF8'], music: { scale: [0, 2, 4, 7, 9], root: 62, bpm: 92, wave: 'sine' }, accent: '#0EA5E9',
  },
  4: {
    skyTop: '#C4B5FD', skyBottom: '#F5F3FF', frame: '#A8A29E', frameDark: '#6B6460',
    floor: '#E7E0D4', floorAlt: '#DDD4C4', floorDot: '#CFC4B0',
    wall: '#8D99AE', wallDark: '#5C677D', wallLight: '#C3CBD9', wallAccent: '#FFFFFF',
    water: '#60A5FA', waterLight: '#BFDBFE', bridge: '#A47148', ice: '#E3F2FD',
    wallStyle: 'rock', decor: 'pebbles', timedKind: 'spring', critter: 'frog', particles: 'sparkles',
    hills: ['#A78BFA', '#7C3AED'], music: { scale: [0, 2, 4, 5, 7, 9], root: 55, bpm: 100, wave: 'triangle' }, accent: '#8B5CF6',
  },
  5: {
    skyTop: '#FBCFE8', skyBottom: '#FFF1F8', frame: '#C084FC', frameDark: '#7E22CE',
    floor: '#F3E8FF', floorAlt: '#EAD9FC', floorDot: '#DDC4F7',
    wall: '#E0A96D', wallDark: '#A86B32', wallLight: '#F6D3A7', wallAccent: '#F43F5E',
    water: '#60A5FA', waterLight: '#BFDBFE', bridge: '#A47148', ice: '#E3F2FD',
    wallStyle: 'brick', decor: 'banners', timedKind: 'spring', critter: 'frog', particles: 'sparkles',
    hills: ['#F9A8D4', '#EC4899'], music: { scale: [0, 4, 7, 9, 11], root: 60, bpm: 108, wave: 'square' }, accent: '#D946EF',
  },
  6: {
    skyTop: '#3B2667', skyBottom: '#7B5EA7', frame: '#5B4B8A', frameDark: '#2E2350',
    floor: '#B9A6E0', floorAlt: '#AD98D8', floorDot: '#9C86CC',
    wall: '#6D5BA8', wallDark: '#463A75', wallLight: '#9F8FD8', wallAccent: '#5EEAD4',
    water: '#4338CA', waterLight: '#A5B4FC', bridge: '#8B6B4A', ice: '#E3F2FD',
    wallStyle: 'crystal', decor: 'glow', timedKind: 'mushroom', critter: 'frog', particles: 'sparkles',
    hills: ['#4C3A80', '#2E2350'], music: { scale: [0, 3, 5, 7, 10], root: 52, bpm: 88, wave: 'sine' }, accent: '#A78BFA',
  },
  7: {
    skyTop: '#22D3EE', skyBottom: '#CFFAFE', frame: '#F4D58D', frameDark: '#C9A04E',
    floor: '#FDE9B5', floorAlt: '#F8DFA0', floorDot: '#EFD08A',
    wall: '#2DA44E', wallDark: '#1A7F37', wallLight: '#6FDD8B', wallAccent: '#FF7B72',
    water: '#06B6D4', waterLight: '#A5F3FC', bridge: '#B5651D', ice: '#E3F2FD',
    wallStyle: 'palm', decor: 'shells', timedKind: 'spring', critter: 'frog', particles: 'bubbles',
    hills: ['#67E8F9', '#06B6D4'], music: { scale: [0, 2, 4, 7, 9], root: 64, bpm: 112, wave: 'triangle' }, accent: '#F59E0B',
  },
  8: {
    skyTop: '#A5D8FF', skyBottom: '#F1F8FF', frame: '#D0EBFF', frameDark: '#74A9D8',
    floor: '#F8FBFF', floorAlt: '#EEF5FD', floorDot: '#DCE9F7',
    wall: '#2B8A6E', wallDark: '#1B5E4B', wallLight: '#63C7A6', wallAccent: '#FFFFFF',
    water: '#74C0FC', waterLight: '#D0EBFF', bridge: '#A47148', ice: '#BDE4FF',
    wallStyle: 'snowtree', decor: 'snow', timedKind: 'snowman', critter: 'penguin', particles: 'snow',
    hills: ['#E7F5FF', '#C5E3FA'], music: { scale: [0, 2, 4, 7, 11], root: 67, bpm: 90, wave: 'sine' }, accent: '#3B82F6',
  },
  9: {
    skyTop: '#FFC9DE', skyBottom: '#D6F0FF', frame: '#FFFFFF', frameDark: '#C5DCF0',
    floor: '#FFE3F1', floorAlt: '#FFD6EA', floorDot: '#F7B9D7',
    wall: '#FFFFFF', wallDark: '#9CC3EA', wallLight: '#FFFFFF', wallAccent: '#FFD43B',
    water: '#BFE3FF', waterLight: '#EAF6FF', bridge: '#FF8FA3', ice: '#E3F2FD',
    wallStyle: 'cloudpuff', decor: 'stars', timedKind: 'cloud', critter: 'bee', particles: 'sparkles',
    hills: ['#FFFFFF', '#EAF6FF'], music: { scale: [0, 2, 4, 7, 9], root: 69, bpm: 96, wave: 'sine' }, accent: '#EC4899',
  },
  10: {
    skyTop: '#FDE68A', skyBottom: '#FFF7E6', frame: '#F59E0B', frameDark: '#B45309',
    floor: '#FFF4D6', floorAlt: '#FDECC0', floorDot: '#F6DDA0',
    wall: '#EF6B73', wallDark: '#B83A44', wallLight: '#FFA8AE', wallAccent: '#FFD43B',
    water: '#60A5FA', waterLight: '#BFDBFE', bridge: '#C68B59', ice: '#CFE8FF',
    wallStyle: 'gem', decor: 'confetti', timedKind: 'spring', critter: 'frog', particles: 'sparkles',
    hills: ['#FCD34D', '#F59E0B'], music: { scale: [0, 2, 4, 5, 7, 9, 11], root: 60, bpm: 116, wave: 'square' }, accent: '#F97316',
  },
};

export const themeFor = (world: number) => THEMES[Math.min(10, Math.max(1, world))];
