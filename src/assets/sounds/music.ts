/**
 * Música de fundo procedural: uma melodia suave e repetitiva por mundo,
 * gerada a partir da escala do tema (sem arquivos de áudio).
 */
export interface MusicStyle {
  scale: number[];
  root: number;
  bpm: number;
  wave: OscillatorType;
}

export interface Pattern {
  melody: (number | null)[];
  bass: number[];
  stepsPerBar: number;
}

/** Progressão I – V – vi – IV adaptada à escala do mundo. */
export function buildPattern(style: MusicStyle, seed: number): Pattern {
  let s = seed >>> 0 || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const degreeToSemi = (deg: number) => {
    const len = style.scale.length;
    const oct = Math.floor(deg / len);
    return style.scale[((deg % len) + len) % len] + oct * 12;
  };
  const chords = [0, 4, 5, 3];
  const melody: (number | null)[] = [];
  const bass: number[] = [];
  let deg = 2;
  for (let bar = 0; bar < 4; bar++) {
    const chordRoot = chords[bar];
    bass.push(style.root - 24 + [0, 7, 9, 5][bar]);
    for (let step = 0; step < 8; step++) {
      if (rand() < (step % 2 === 0 ? 0.85 : 0.35)) {
        deg += Math.round((rand() - 0.5) * 3);
        if (step === 0) deg = chordRoot + (rand() < 0.5 ? 0 : 2);
        deg = Math.max(0, Math.min(style.scale.length * 2, deg));
        melody.push(style.root + degreeToSemi(deg));
      } else melody.push(null);
    }
  }
  // Repete com pequena variação para formar 8 compassos.
  const second = melody.map((n, i) => (n !== null && i % 8 === 7 ? n + 2 : n));
  return { melody: [...melody, ...second], bass: [...bass, ...bass], stepsPerBar: 8 };
}
