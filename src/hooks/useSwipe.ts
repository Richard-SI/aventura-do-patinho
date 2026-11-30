import type { Dir } from '../game/mazes/grid';

export interface SwipeOptions {
  /** Distância mínima (px) para contar como deslizar. */
  minDistance: number;
  /** Tempo máximo (ms) — crianças deslizam devagar, então é generoso. */
  maxDuration: number;
}

export const DEFAULT_SWIPE: SwipeOptions = { minDistance: 28, maxDuration: 1200 };

/** Reconhecedor puro de gesto: devolve a direção dominante ou null. */
export function detectSwipe(
  start: { x: number; y: number; t: number },
  end: { x: number; y: number; t: number },
  opts: SwipeOptions = DEFAULT_SWIPE,
): Dir | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.hypot(dx, dy);
  if (dist < opts.minDistance || end.t - start.t > opts.maxDuration) return null;
  // Exige uma direção razoavelmente clara (evita diagonais ambíguas).
  if (Math.abs(Math.abs(dx) - Math.abs(dy)) < dist * 0.15) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** Liga o reconhecimento de deslize em um elemento (toque ou mouse). */
export function useSwipe(el: HTMLElement, onSwipe: (dir: Dir) => void, opts: SwipeOptions = DEFAULT_SWIPE) {
  const starts = new Map<number, { x: number; y: number; t: number }>();
  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, .dpad, .joystick, .modal')) return;
    starts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
  };
  const up = (e: PointerEvent) => {
    const s = starts.get(e.pointerId);
    starts.delete(e.pointerId);
    if (!s) return;
    const dir = detectSwipe(s, { x: e.clientX, y: e.clientY, t: performance.now() }, opts);
    if (dir) onSwipe(dir);
  };
  const cancel = (e: PointerEvent) => starts.delete(e.pointerId);
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', cancel);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', cancel);
  };
}
