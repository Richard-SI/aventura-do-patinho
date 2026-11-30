/**
 * Máscaras dão formatos especiais aos labirintos (coração, estrela, patinho...).
 * Recebem coordenadas normalizadas em [-1, 1] e dizem se a célula existe.
 */
export type MaskName = 'rect' | 'circle' | 'heart' | 'diamond' | 'star' | 'duck' | 'ring' | 'cross' | 'cloud';

type MaskFn = (u: number, v: number) => boolean;

const masks: Record<MaskName, MaskFn> = {
  rect: () => true,
  circle: (u, v) => u * u + v * v <= 1.08,
  diamond: (u, v) => Math.abs(u) + Math.abs(v) <= 1.12,
  ring: (u, v) => {
    const r = u * u + v * v;
    return r <= 1.08 && r >= 0.12;
  },
  cross: (u, v) => Math.abs(u) <= 0.42 || Math.abs(v) <= 0.42,
  heart: (u, v) => {
    // Curva do coração (y para cima), levemente ampliada.
    const x = u * 1.22;
    const y = -v * 1.3 + 0.25;
    const a = x * x + y * y - 1;
    return a * a * a - x * x * y * y * y <= 0;
  },
  star: (u, v) => {
    const ang = Math.atan2(v, u) + Math.PI / 2;
    const r = Math.sqrt(u * u + v * v);
    const k = Math.cos((5 * ang) / 2);
    const lim = 0.62 + 0.5 * Math.abs(k) ** 1.4;
    return r <= lim;
  },
  duck: (u, v) => {
    // Corpo (elipse grande embaixo) + cabeça (círculo em cima à esquerda) + bico.
    const body = ((u - 0.05) / 1.0) ** 2 + ((v - 0.38) / 0.62) ** 2 <= 1;
    const head = ((u + 0.32) / 0.5) ** 2 + ((v + 0.48) / 0.5) ** 2 <= 1;
    const beak = u <= -0.62 && u >= -1.05 && v >= -0.55 && v <= -0.3;
    return body || head || beak;
  },
  cloud: (u, v) => {
    const c = (cx: number, cy: number, r: number) => (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
    return c(-0.5, 0.2, 0.55) || c(0.05, -0.2, 0.7) || c(0.55, 0.2, 0.55) || (v >= 0.1 && v <= 0.72 && Math.abs(u) <= 0.95);
  },
};

export function buildMask(name: MaskName, cols: number, rows: number): boolean[] {
  const out: boolean[] = new Array(cols * rows);
  const fn = masks[name];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const u = cols === 1 ? 0 : ((x + 0.5) / cols) * 2 - 1;
      const v = rows === 1 ? 0 : ((y + 0.5) / rows) * 2 - 1;
      out[y * cols + x] = fn(u, v);
    }
  }
  return keepLargestComponent(out, cols, rows);
}

/** Mantém apenas o maior pedaço conectado da máscara (garante que tudo é alcançável). */
export function keepLargestComponent(mask: boolean[], cols: number, rows: number): boolean[] {
  const comp = new Int32Array(cols * rows).fill(-1);
  let best = -1;
  let bestSize = 0;
  let id = 0;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || comp[i] !== -1) continue;
    let size = 0;
    const stack = [i];
    comp[i] = id;
    while (stack.length) {
      const c = stack.pop()!;
      size++;
      const x = c % cols;
      const y = (c / cols) | 0;
      const ns = [x > 0 ? c - 1 : -1, x < cols - 1 ? c + 1 : -1, y > 0 ? c - cols : -1, y < rows - 1 ? c + cols : -1];
      for (const n of ns) {
        if (n >= 0 && mask[n] && comp[n] === -1) {
          comp[n] = id;
          stack.push(n);
        }
      }
    }
    if (size > bestSize) {
      bestSize = size;
      best = id;
    }
    id++;
  }
  return mask.map((m, i) => m && comp[i] === best);
}
