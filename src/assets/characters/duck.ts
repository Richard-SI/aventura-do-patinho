import type { SkinDef } from '../../services/shop';

/**
 * Patinho original desenhado em SVG (vista lateral, olhando para a direita).
 * Cada quadro de animação é gerado a partir das cores da "skin" escolhida.
 */
export type DuckFrame = 'idle' | 'blink' | 'walk1' | 'walk2' | 'happy' | 'oops' | 'sleep';
export const DUCK_FRAMES: readonly DuckFrame[] = ['idle', 'blink', 'walk1', 'walk2', 'happy', 'oops', 'sleep'];

const INK = '#3B2F2F';

function feet(frame: DuckFrame, beak: string) {
  const foot = (x: number, y: number, rot: number) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-3 -10 L-3 0 M3 -10 L3 0" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M-9 0 Q-10 6 -4 6 Q0 9 4 6 Q11 6 10 0 Q5 -3 0 -2 Q-5 -3 -9 0Z" fill="${beak}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>`;
  switch (frame) {
    case 'walk1':
      return foot(48, 112, -18) + foot(76, 114, 8);
    case 'walk2':
      return foot(52, 114, 10) + foot(72, 111, -16);
    case 'happy':
      return foot(50, 118, -25) + foot(76, 118, 25);
    case 'sleep':
      return foot(54, 114, 0) + foot(70, 114, 0);
    default:
      return foot(52, 114, 0) + foot(74, 114, 0);
  }
}

function eyes(frame: DuckFrame) {
  if (frame === 'blink' || frame === 'sleep')
    return `<path d="M79 42 Q87 48 95 42" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  if (frame === 'happy')
    return `<path d="M79 44 Q87 34 95 44" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  const big = frame === 'oops';
  const rx = big ? 9.5 : 8.5;
  const ry = big ? 12 : 10.5;
  return (
    `<ellipse cx="87" cy="40" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="3"/>` +
    `<ellipse cx="${big ? 87 : 89}" cy="${big ? 40 : 41}" rx="${big ? 4 : 5.2}" ry="${big ? 5 : 7}" fill="${INK}"/>` +
    `<circle cx="${big ? 89 : 91}" cy="${big ? 37 : 37.5}" r="2.4" fill="#fff"/>` +
    `<circle cx="87" cy="45" r="1.2" fill="#fff" opacity="0.8"/>`
  );
}

function beak(frame: DuckFrame, color: string) {
  const open = frame === 'happy' || frame === 'oops';
  if (open)
    return (
      `<path d="M98 47 Q112 42 121 48 Q112 52 99 51Z" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M99 54 Q110 56 117 60 Q108 64 98 59Z" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M99 51 Q106 54 99 55Z" fill="#C2410C"/>`
    );
  return (
    `<path d="M97 46 Q113 41 122 50 Q113 58 97 56 Q94 51 97 46Z" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M99 51 Q110 52 120 50" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.6"/>` +
    `<ellipse cx="106" cy="47.5" rx="5" ry="1.8" fill="#fff" opacity="0.45"/>`
  );
}

function wing(frame: DuckFrame, dark: string) {
  if (frame === 'happy')
    return `<path d="M44 72 Q30 44 46 40 Q58 48 60 72Z" fill="${dark}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  if (frame === 'oops')
    return `<path d="M42 78 Q26 62 34 56 Q50 60 58 78Z" fill="${dark}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  const dy = frame === 'walk1' ? -2 : frame === 'walk2' ? 2 : 0;
  return `<path d="M38 ${78 + dy} Q46 ${62 + dy} 64 ${70 + dy} Q66 ${86 + dy} 50 ${92 + dy} Q38 ${92 + dy} 38 ${78 + dy}Z" fill="${dark}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M46 ${84 + dy} Q52 ${82 + dy} 56 ${86 + dy}" stroke="${INK}" stroke-width="2" fill="none" opacity="0.35" stroke-linecap="round"/>`;
}

export function duckSvg(skin: SkinDef, frame: DuckFrame, px = 256): string {
  const headY = frame === 'walk1' || frame === 'walk2' ? 1.5 : frame === 'sleep' ? 4 : 0;
  const zzz =
    frame === 'sleep'
      ? `<text x="100" y="22" font-family="Arial" font-weight="bold" font-size="18" fill="#5C7CFA">z</text><text x="112" y="10" font-family="Arial" font-weight="bold" font-size="13" fill="#5C7CFA">z</text>`
      : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${Math.round((px * 144) / 128)}" viewBox="0 -16 128 144">
  ${feet(frame, skin.beak)}
  <path d="M30 70 Q14 58 18 48 Q28 56 40 60Z" fill="${skin.body}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="62" cy="82" rx="38" ry="29" fill="${skin.body}" stroke="${INK}" stroke-width="3.5"/>
  <ellipse cx="70" cy="90" rx="24" ry="15" fill="${skin.belly}" opacity="0.9"/>
  <path d="M34 74 Q44 58 62 58" stroke="#fff" stroke-width="4" fill="none" opacity="0.35" stroke-linecap="round"/>
  ${wing(frame, skin.bodyDark)}
  <g transform="translate(0 ${headY})">
    <circle cx="80" cy="44" r="27" fill="${skin.body}" stroke="${INK}" stroke-width="3.5"/>
    <path d="M62 30 Q70 20 84 19" stroke="#fff" stroke-width="4" fill="none" opacity="0.4" stroke-linecap="round"/>
    <path d="M76 18 Q72 6 82 4 Q78 12 86 10 Q84 16 80 19Z" fill="${skin.body}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="92" cy="56" rx="6.5" ry="4" fill="#FF8FA3" opacity="0.65"/>
    ${eyes(frame)}
    ${beak(frame, skin.beak)}
  </g>
  ${zzz}
</svg>`;
}

/** Chapéus e acessórios desenhados no mesmo quadro (viewBox 0 -16 128 144) do patinho. */
export function hatSvg(id: string, px = 256): string | null {
  const wrap = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${Math.round((px * 144) / 128)}" viewBox="0 -16 128 144">${inner}</svg>`;
  const s = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  switch (id) {
    case 'laco':
      return wrap(`<g transform="translate(70 16) rotate(-12)"><path d="M0 0 L-18 -10 Q-22 0 -18 10Z" fill="#FF6B9A" ${s}/><path d="M0 0 L18 -10 Q22 0 18 10Z" fill="#FF6B9A" ${s}/><circle r="6" fill="#F03E6E" ${s}/></g>`);
    case 'bone':
      return wrap(`<path d="M56 26 Q58 4 82 4 Q104 6 104 26Z" fill="#4DABF7" ${s}/><path d="M96 24 Q116 22 124 28 Q112 32 96 30Z" fill="#1C7ED6" ${s}/><circle cx="80" cy="5" r="4" fill="#FFD43B" ${s}/>`);
    case 'flor':
      return wrap(`<g transform="translate(66 18)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="7" ry="11" transform="rotate(${a}) translate(0 -9)" fill="#FFC9DE" ${s}/>`).join('')}<circle r="6" fill="#FFD43B" ${s}/></g>`);
    case 'festa':
      return wrap(`<path d="M66 22 L82 -6 L96 22Z" fill="#B197FC" ${s} transform="rotate(8 82 10)"/><circle cx="85" cy="-4" r="5" fill="#FF6B6B" ${s} transform="rotate(8 82 10)"/><path d="M72 14 L90 10 M70 20 L94 16" stroke="#FFD43B" stroke-width="3" transform="rotate(8 82 10)"/>`);
    case 'oculos':
      return wrap(`<g><rect x="76" y="32" width="20" height="15" rx="6" fill="#212529" ${s}/><rect x="98" y="33" width="12" height="13" rx="5" fill="#212529" ${s}/><path d="M96 38 L98 38 M76 38 L62 34" ${s}/><path d="M80 36 L86 36" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/></g>`);
    case 'cachecol':
      return wrap(`<path d="M58 64 Q80 74 102 62 L104 72 Q80 84 56 74Z" fill="#FF6B6B" ${s}/><path d="M64 72 L58 96 L70 96 L72 76Z" fill="#FA5252" ${s}/><path d="M60 88 L70 88" stroke="#fff" stroke-width="3"/>`);
    case 'pirata':
      return wrap(`<path d="M50 24 Q60 0 82 2 Q104 0 112 24 Q82 16 50 24Z" fill="#343A40" ${s}/><path d="M50 24 Q82 14 112 24" stroke="#FFD43B" stroke-width="3" fill="none"/><circle cx="81" cy="12" r="5" fill="#fff" ${s}/>`);
    case 'mago':
      return wrap(`<path d="M58 24 Q74 -8 92 -10 Q86 6 104 24Z" fill="#5F3DC4" ${s}/><path d="M50 24 Q82 32 112 22 Q82 16 50 24Z" fill="#7048E8" ${s}/><path d="M78 6 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#FFD43B"/>`);
    case 'coroa':
      return wrap(`<path d="M60 26 L58 4 L70 14 L80 0 L90 14 L102 4 L100 26Z" fill="#FFD43B" ${s}/><circle cx="80" cy="18" r="4" fill="#FF6B6B" ${s}/><circle cx="67" cy="20" r="3" fill="#4DABF7"/><circle cx="93" cy="20" r="3" fill="#69DB7C"/>`);
    default:
      return null;
  }
}
