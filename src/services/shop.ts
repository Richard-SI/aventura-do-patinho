/** Guarda-roupa do patinho: tudo é comprado com moedas do jogo (sem dinheiro real). */
export interface SkinDef {
  id: string;
  name: string;
  price: number;
  body: string;
  bodyDark: string;
  belly: string;
  beak: string;
  /** Requer concluir uma fase em vez de moedas. */
  requiresLevel?: number;
}

export const SKINS: readonly SkinDef[] = [
  { id: 'classico', name: 'Clássico', price: 0, body: '#FFD43B', bodyDark: '#F59F00', belly: '#FFF3BF', beak: '#FF922B' },
  { id: 'branquinho', name: 'Branquinho', price: 25, body: '#F8F9FA', bodyDark: '#CED4DA', belly: '#FFFFFF', beak: '#FFA94D' },
  { id: 'rosinha', name: 'Rosinha', price: 40, body: '#FFA8D2', bodyDark: '#E64980', belly: '#FFDEEB', beak: '#FF8787' },
  { id: 'azulzinho', name: 'Azulzinho', price: 40, body: '#74C0FC', bodyDark: '#1C7ED6', belly: '#D0EBFF', beak: '#FFA94D' },
  { id: 'menta', name: 'Menta', price: 60, body: '#8CE99A', bodyDark: '#2F9E44', belly: '#EBFBEE', beak: '#FFA94D' },
  { id: 'lilas', name: 'Lilás', price: 80, body: '#D0BFFF', bodyDark: '#7048E8', belly: '#F3F0FF', beak: '#FFA94D' },
  { id: 'chocolate', name: 'Chocolate', price: 100, body: '#C08457', bodyDark: '#8B5A2B', belly: '#F1D3B3', beak: '#FFB347' },
  { id: 'dourado', name: 'Dourado', price: 0, body: '#FFE066', bodyDark: '#E8A600', belly: '#FFF9DB', beak: '#FF6B00', requiresLevel: 100 },
];

export interface HatDef {
  id: string;
  name: string;
  price: number;
  emoji: string;
}

export const HATS: readonly HatDef[] = [
  { id: 'nenhum', name: 'Sem chapéu', price: 0, emoji: '🚫' },
  { id: 'laco', name: 'Laço', price: 15, emoji: '🎀' },
  { id: 'bone', name: 'Boné', price: 20, emoji: '🧢' },
  { id: 'flor', name: 'Florzinha', price: 25, emoji: '🌸' },
  { id: 'festa', name: 'Chapéu de festa', price: 35, emoji: '🥳' },
  { id: 'oculos', name: 'Óculos legais', price: 45, emoji: '🕶️' },
  { id: 'cachecol', name: 'Cachecol', price: 50, emoji: '🧣' },
  { id: 'pirata', name: 'Chapéu pirata', price: 70, emoji: '🏴‍☠️' },
  { id: 'mago', name: 'Chapéu de mago', price: 90, emoji: '🧙' },
  { id: 'coroa', name: 'Coroa', price: 150, emoji: '👑' },
];

export const skinById = (id: string) => SKINS.find((s) => s.id === id) ?? SKINS[0];
export const hatById = (id: string) => HATS.find((h) => h.id === id) ?? HATS[0];
