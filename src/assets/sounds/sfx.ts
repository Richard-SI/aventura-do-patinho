/**
 * Efeitos sonoros sintetizados com Web Audio (nenhum arquivo de áudio:
 * carregamento instantâneo e funcionamento offline).
 */
export type SfxName =
  | 'step' | 'coin' | 'key' | 'door' | 'locked' | 'bump' | 'win' | 'star' | 'unlock'
  | 'quack' | 'teleport' | 'slide' | 'chest' | 'click' | 'hint' | 'pop' | 'fanfare' | 'critter';

export interface Synth {
  ctx: AudioContext;
  out: AudioNode;
  tone(freq: number, t: number, dur: number, opts?: { type?: OscillatorType; vol?: number; slide?: number; attack?: number; filter?: number }): void;
  noise(t: number, dur: number, opts?: { vol?: number; filter?: number; type?: BiquadFilterType }): void;
}

const N = (semi: number) => 440 * Math.pow(2, (semi - 69) / 12);

export const SFX: Record<SfxName, (s: Synth, t: number) => void> = {
  step: (s, t) => s.tone(N(76 + Math.floor(Math.random() * 3)), t, 0.06, { type: 'sine', vol: 0.12, slide: 0.7 }),
  coin: (s, t) => {
    s.tone(N(83), t, 0.08, { type: 'square', vol: 0.12, filter: 3000 });
    s.tone(N(88), t + 0.07, 0.22, { type: 'square', vol: 0.12, filter: 3000 });
  },
  key: (s, t) => [72, 76, 79, 84, 88].forEach((n, i) => s.tone(N(n), t + i * 0.06, 0.18, { type: 'triangle', vol: 0.18 })),
  door: (s, t) => {
    s.tone(N(48), t, 0.25, { type: 'sawtooth', vol: 0.12, slide: 1.5, filter: 900 });
    [67, 71, 74].forEach((n, i) => s.tone(N(n), t + 0.12 + i * 0.07, 0.2, { type: 'triangle', vol: 0.15 }));
  },
  locked: (s, t) => {
    s.tone(N(62), t, 0.1, { type: 'square', vol: 0.08, filter: 1200 });
    s.tone(N(58), t + 0.1, 0.16, { type: 'square', vol: 0.08, filter: 1200 });
  },
  bump: (s, t) => s.tone(N(52), t, 0.16, { type: 'sine', vol: 0.25, slide: 0.55 }),
  win: (s, t) => [72, 76, 79, 84].forEach((n, i) => s.tone(N(n), t + i * 0.11, i === 3 ? 0.5 : 0.14, { type: 'triangle', vol: 0.2 })),
  star: (s, t) => {
    s.tone(N(88), t, 0.25, { type: 'sine', vol: 0.18 });
    s.tone(N(95), t + 0.05, 0.3, { type: 'sine', vol: 0.1 });
  },
  unlock: (s, t) => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => s.tone(N(n), t + i * 0.07, 0.3, { type: 'triangle', vol: 0.15 })),
  fanfare: (s, t) => {
    const seq: [number, number, number][] = [[67, 0, 0.12], [67, 0.13, 0.12], [67, 0.26, 0.12], [72, 0.4, 0.5], [76, 0.95, 0.2], [74, 1.15, 0.2], [72, 1.35, 0.2], [79, 1.55, 0.8]];
    seq.forEach(([n, d, l]) => {
      s.tone(N(n), t + d, l, { type: 'square', vol: 0.09, filter: 2500 });
      s.tone(N(n - 12), t + d, l, { type: 'triangle', vol: 0.12 });
    });
  },
  quack: (s, t) => {
    for (let i = 0; i < 2; i++) {
      s.tone(520, t + i * 0.18, 0.13, { type: 'sawtooth', vol: 0.22, slide: 0.62, filter: 1500, attack: 0.005 });
      s.tone(780, t + i * 0.18, 0.1, { type: 'square', vol: 0.06, slide: 0.6, filter: 1800, attack: 0.005 });
    }
  },
  teleport: (s, t) => {
    s.tone(N(60), t, 0.35, { type: 'sine', vol: 0.18, slide: 4 });
    s.tone(N(72), t + 0.05, 0.3, { type: 'triangle', vol: 0.08, slide: 3 });
  },
  slide: (s, t) => s.noise(t, 0.25, { vol: 0.08, filter: 4000, type: 'highpass' }),
  chest: (s, t) => {
    s.tone(N(55), t, 0.12, { type: 'square', vol: 0.08, filter: 800 });
    [76, 79, 83, 88, 91].forEach((n, i) => s.tone(N(n), t + 0.1 + i * 0.05, 0.25, { type: 'square', vol: 0.07, filter: 3500 }));
  },
  click: (s, t) => s.tone(N(79), t, 0.05, { type: 'sine', vol: 0.15, slide: 1.2 }),
  hint: (s, t) => [84, 88, 91].forEach((n, i) => s.tone(N(n), t + i * 0.08, 0.3, { type: 'sine', vol: 0.12 })),
  pop: (s, t) => s.tone(N(70), t, 0.08, { type: 'sine', vol: 0.2, slide: 1.8 }),
  critter: (s, t) => {
    s.tone(N(81), t, 0.07, { type: 'triangle', vol: 0.12, slide: 1.3 });
    s.tone(N(84), t + 0.08, 0.09, { type: 'triangle', vol: 0.12, slide: 0.8 });
  },
};
