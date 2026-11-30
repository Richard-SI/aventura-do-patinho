/**
 * Itens do labirinto desenhados em SVG (originais). Todos em quadro 64x64.
 */
const INK = '#3B2F2F';
const svg = (inner: string, px = 128) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 64 64">${inner}</svg>`;

export const KEY_HEX: Record<string, { main: string; dark: string; light: string }> = {
  red: { main: '#FF6B6B', dark: '#C92A2A', light: '#FFC9C9' },
  blue: { main: '#4DABF7', dark: '#1864AB', light: '#D0EBFF' },
  green: { main: '#51CF66', dark: '#2B8A3E', light: '#D3F9D8' },
  purple: { main: '#B197FC', dark: '#5F3DC4', light: '#E5DBFF' },
  gold: { main: '#FFD43B', dark: '#E67700', light: '#FFF3BF' },
};

export const TUNNEL_HEX = ['#9775FA', '#20C997', '#FF922B'];

export function coinSvg() {
  return svg(`
    <circle cx="32" cy="34" r="22" fill="#E8A600"/>
    <circle cx="32" cy="31" r="22" fill="#FFD43B" stroke="${INK}" stroke-width="3"/>
    <circle cx="32" cy="31" r="15" fill="none" stroke="#F59F00" stroke-width="3"/>
    <path d="M32 21 l3 6.5 7 .8 -5.2 4.8 1.4 7 -6.2 -3.6 -6.2 3.6 1.4 -7 -5.2 -4.8 7 -.8z" fill="#FFF3BF" stroke="#E67700" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M18 22 Q22 15 30 13" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7"/>`);
}

export function keySvg(color: string) {
  const c = KEY_HEX[color];
  return svg(`
    <g transform="rotate(-35 32 32)">
      <rect x="28" y="26" width="30" height="10" rx="4" fill="${c.main}" stroke="${INK}" stroke-width="3"/>
      <rect x="46" y="34" width="6" height="10" rx="2" fill="${c.main}" stroke="${INK}" stroke-width="3"/>
      <rect x="38" y="34" width="5" height="7" rx="2" fill="${c.main}" stroke="${INK}" stroke-width="3"/>
      <circle cx="18" cy="31" r="13" fill="${c.main}" stroke="${INK}" stroke-width="3"/>
      <circle cx="18" cy="31" r="5" fill="${c.dark}"/>
      <path d="M10 24 Q14 20 20 20" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7"/>
    </g>`);
}

export function doorSvg(color: string) {
  const c = KEY_HEX[color];
  return svg(`
    <rect x="4" y="4" width="56" height="58" rx="10" fill="${c.dark}"/>
    <rect x="6" y="4" width="52" height="54" rx="10" fill="${c.main}" stroke="${INK}" stroke-width="3"/>
    <rect x="12" y="10" width="17" height="20" rx="4" fill="${c.light}" opacity="0.55"/>
    <rect x="35" y="10" width="17" height="20" rx="4" fill="${c.light}" opacity="0.55"/>
    <rect x="12" y="34" width="40" height="18" rx="4" fill="${c.light}" opacity="0.35"/>
    <circle cx="32" cy="38" r="8" fill="#FFF3BF" stroke="${INK}" stroke-width="2.5"/>
    <path d="M32 36 v6" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="32" cy="35" r="2.6" fill="${INK}"/>`);
}

export function chestSvg(open: boolean) {
  if (open)
    return svg(`
      <path d="M8 26 Q8 8 32 8 Q56 8 56 26Z" fill="#A0522D" stroke="${INK}" stroke-width="3" transform="translate(0 -6) rotate(-14 8 26)"/>
      <rect x="8" y="28" width="48" height="28" rx="6" fill="#B5651D" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="32" cy="29" rx="20" ry="6" fill="#FFD43B" stroke="#E67700" stroke-width="2"/>
      <circle cx="24" cy="26" r="4" fill="#FFE066" stroke="#E67700" stroke-width="1.5"/>
      <circle cx="38" cy="25" r="4" fill="#FFE066" stroke="#E67700" stroke-width="1.5"/>
      <path d="M30 18 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2z" fill="#fff"/>
      <rect x="8" y="38" width="48" height="5" fill="#E8A600" stroke="${INK}" stroke-width="2"/>`);
  return svg(`
    <rect x="8" y="26" width="48" height="30" rx="6" fill="#B5651D" stroke="${INK}" stroke-width="3"/>
    <path d="M8 28 Q8 10 32 10 Q56 10 56 28Z" fill="#CD7F32" stroke="${INK}" stroke-width="3"/>
    <rect x="8" y="26" width="48" height="6" fill="#E8A600" stroke="${INK}" stroke-width="2"/>
    <rect x="18" y="12" width="5" height="44" fill="#E8A600" opacity="0.8"/>
    <rect x="41" y="12" width="5" height="44" fill="#E8A600" opacity="0.8"/>
    <rect x="26" y="28" width="12" height="13" rx="3" fill="#FFD43B" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="32" cy="33" r="2" fill="${INK}"/>
    <path d="M14 20 Q18 14 26 13" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.5"/>`);
}

/** Ninho com ovinhos e bandeirinha: o destino do patinho. */
export function nestSvg() {
  return svg(`
    <path d="M44 6 L44 40" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M45 7 L60 12 L45 18Z" fill="#FF6B6B" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="32" cy="46" rx="26" ry="13" fill="#A0522D" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="32" cy="41" rx="20" ry="7" fill="#6B3E1E"/>
    <ellipse cx="25" cy="38" rx="6" ry="8" fill="#FFF9DB" stroke="${INK}" stroke-width="2.5"/>
    <ellipse cx="37" cy="37" rx="6" ry="8" fill="#E7F5FF" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="35" cy="34" r="1.5" fill="#74C0FC"/>
    <path d="M10 44 Q20 50 30 46 M34 50 Q44 54 54 44 M14 50 Q24 56 36 54" stroke="#D2A26B" stroke-width="2.5" fill="none" stroke-linecap="round"/>`);
}

export function tunnelSvg(color: string) {
  return svg(`
    <ellipse cx="32" cy="36" rx="27" ry="22" fill="${color}" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="32" cy="38" rx="19" ry="14" fill="#1A1033"/>
    <ellipse cx="32" cy="40" rx="12" ry="8" fill="#2C1A55"/>
    <path d="M14 28 Q20 18 32 16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.6"/>
    <circle cx="22" cy="40" r="2" fill="#fff" opacity="0.8"/><circle cx="42" cy="36" r="1.6" fill="#fff" opacity="0.8"/>`);
}

/** Obstáculos temporizados (aparecem/somem). `up` = bloqueando. */
export function timedSvg(kind: 'mushroom' | 'snowman' | 'cloud' | 'spring', up: boolean) {
  if (kind === 'mushroom')
    return up
      ? svg(`<rect x="24" y="34" width="16" height="22" rx="6" fill="#FFF3BF" stroke="${INK}" stroke-width="3"/>
        <path d="M6 36 Q6 8 32 8 Q58 8 58 36Z" fill="#E64980" stroke="${INK}" stroke-width="3"/>
        <circle cx="20" cy="22" r="5" fill="#fff"/><circle cx="40" cy="18" r="4" fill="#fff"/><circle cx="46" cy="30" r="3" fill="#fff"/>
        <circle cx="28" cy="46" r="2" fill="${INK}"/><circle cx="36" cy="46" r="2" fill="${INK}"/>`)
      : svg(`<ellipse cx="32" cy="50" rx="20" ry="8" fill="#E64980" stroke="${INK}" stroke-width="3" opacity="0.85"/><circle cx="26" cy="48" r="2.5" fill="#fff"/><circle cx="38" cy="50" r="2" fill="#fff"/>`);
  if (kind === 'snowman')
    return up
      ? svg(`<circle cx="32" cy="44" r="15" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <circle cx="32" cy="22" r="11" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <path d="M32 23 L42 25 L32 27Z" fill="#FF922B"/><circle cx="28" cy="19" r="1.8" fill="${INK}"/><circle cx="36" cy="19" r="1.8" fill="${INK}"/>
        <path d="M22 30 Q32 36 42 30 L42 34 Q32 40 22 34Z" fill="#4DABF7" stroke="${INK}" stroke-width="2"/>
        <circle cx="32" cy="42" r="2" fill="${INK}"/><circle cx="32" cy="50" r="2" fill="${INK}"/>`)
      : svg(`<ellipse cx="32" cy="50" rx="18" ry="7" fill="#fff" stroke="${INK}" stroke-width="3" opacity="0.8"/>`);
  if (kind === 'cloud')
    return up
      ? svg(`<path d="M12 46 Q4 46 6 36 Q8 28 18 30 Q20 16 34 18 Q46 14 50 28 Q60 28 58 40 Q58 48 48 48Z" fill="#fff" stroke="#A5D8FF" stroke-width="3"/><circle cx="26" cy="36" r="2" fill="#74C0FC"/><circle cx="40" cy="36" r="2" fill="#74C0FC"/><path d="M29 41 Q33 44 37 41" stroke="#74C0FC" stroke-width="2" fill="none"/>`)
      : svg(`<path d="M12 46 Q4 46 6 36 Q8 28 18 30 Q20 16 34 18 Q46 14 50 28 Q60 28 58 40 Q58 48 48 48Z" fill="#fff" opacity="0.25" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/>`);
  return up
    ? svg(`<rect x="10" y="30" width="44" height="26" rx="8" fill="#FF922B" stroke="${INK}" stroke-width="3"/><path d="M14 30 L22 12 L30 30 L38 12 L46 30" fill="#FFD43B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`)
    : svg(`<rect x="10" y="44" width="44" height="12" rx="6" fill="#FF922B" stroke="${INK}" stroke-width="3" opacity="0.8"/>`);
}

/** Bichinhos que passeiam (patrulheiros). */
export function critterSvg(kind: 'penguin' | 'bee' | 'frog', frame: 0 | 1) {
  const bob = frame ? -2 : 0;
  if (kind === 'penguin')
    return svg(`<g transform="translate(0 ${bob})">
      <ellipse cx="32" cy="38" rx="17" ry="21" fill="#343A40" stroke="${INK}" stroke-width="3"/>
      <ellipse cx="32" cy="42" rx="11" ry="15" fill="#fff"/>
      <circle cx="27" cy="27" r="3" fill="#fff"/><circle cx="37" cy="27" r="3" fill="#fff"/>
      <circle cx="27.5" cy="27.5" r="1.6" fill="${INK}"/><circle cx="36.5" cy="27.5" r="1.6" fill="${INK}"/>
      <path d="M28 32 L32 37 L36 32Z" fill="#FF922B" stroke="${INK}" stroke-width="1.5"/>
      <ellipse cx="${frame ? 24 : 26}" cy="59" rx="6" ry="3" fill="#FF922B" stroke="${INK}" stroke-width="2"/>
      <ellipse cx="${frame ? 40 : 38}" cy="59" rx="6" ry="3" fill="#FF922B" stroke="${INK}" stroke-width="2"/>
      <path d="M16 36 Q${frame ? 8 : 10} 46 16 50" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/></g>`);
  if (kind === 'bee')
    return svg(`<g transform="translate(0 ${bob * 2})">
      <ellipse cx="${frame ? 22 : 24}" cy="20" rx="9" ry="13" fill="#E7F5FF" stroke="${INK}" stroke-width="2.5" opacity="0.9" transform="rotate(-25 24 20)"/>
      <ellipse cx="${frame ? 42 : 40}" cy="20" rx="9" ry="13" fill="#E7F5FF" stroke="${INK}" stroke-width="2.5" opacity="0.9" transform="rotate(25 40 20)"/>
      <ellipse cx="32" cy="38" rx="20" ry="16" fill="#FFD43B" stroke="${INK}" stroke-width="3"/>
      <path d="M24 24 Q22 38 24 52 M34 22 Q32 38 34 54" stroke="${INK}" stroke-width="5" fill="none"/>
      <circle cx="45" cy="34" r="3" fill="${INK}"/><circle cx="46" cy="33" r="1" fill="#fff"/>
      <path d="M44 42 Q48 45 51 41" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`);
  return svg(`<g transform="translate(0 ${bob})">
    <ellipse cx="32" cy="42" rx="22" ry="16" fill="#69DB7C" stroke="${INK}" stroke-width="3"/>
    <circle cx="22" cy="26" r="8" fill="#69DB7C" stroke="${INK}" stroke-width="3"/><circle cx="42" cy="26" r="8" fill="#69DB7C" stroke="${INK}" stroke-width="3"/>
    <circle cx="22" cy="26" r="4" fill="#fff"/><circle cx="42" cy="26" r="4" fill="#fff"/>
    <circle cx="23" cy="27" r="2" fill="${INK}"/><circle cx="43" cy="27" r="2" fill="${INK}"/>
    <path d="M22 44 Q32 52 42 44" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="18" cy="46" rx="4" ry="2.5" fill="#FF8FA3" opacity="0.7"/><ellipse cx="46" cy="46" rx="4" ry="2.5" fill="#FF8FA3" opacity="0.7"/></g>`);
}

export function starSvg(filled = true) {
  return svg(`<path d="M32 5 l8.2 17 18.6 2.4 -13.7 12.8 3.5 18.4 -16.6 -9 -16.6 9 3.5 -18.4 -13.7 -12.8 18.6 -2.4z" fill="${filled ? '#FFD43B' : '#E9ECEF'}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    ${filled ? '<path d="M20 22 Q24 18 28 18" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>' : ''}`);
}

export function footprintSvg() {
  return svg(`<g fill="#000" opacity="0.18"><ellipse cx="32" cy="38" rx="8" ry="9"/><ellipse cx="22" cy="24" rx="4" ry="6" transform="rotate(-20 22 24)"/><ellipse cx="32" cy="20" rx="4" ry="6"/><ellipse cx="42" cy="24" rx="4" ry="6" transform="rotate(20 42 24)"/></g>`, 64);
}

export function sparkleSvg() {
  return svg(`<path d="M32 2 Q35 29 62 32 Q35 35 32 62 Q29 35 2 32 Q29 29 32 2Z" fill="#fff"/>`, 64);
}
