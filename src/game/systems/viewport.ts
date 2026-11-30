import type { Insets } from '../EventBus';

export interface ViewportPlan {
  /** Tamanho em px de tela de cada tile. */
  tilePx: number;
  /** Se true, a câmera segue o patinho (mapa maior que a tela). */
  follow: boolean;
  /** Área disponível (px de tela). */
  area: { x: number; y: number; w: number; h: number };
}

/** Tamanho mínimo confortável de tile para dedos/olhos de criança. */
export const MIN_TILE_PX = 24;
export const MAX_TILE_PX = 110;

/**
 * Decide o zoom do labirinto para uma tela qualquer: usa toda a área livre
 * entre o HUD e os controles; se o mapa ficar pequeno demais, a câmera
 * passa a seguir o patinho com tiles de tamanho confortável.
 */
export function planViewport(viewW: number, viewH: number, insets: Insets, cols: number, rows: number, dpr = 1): ViewportPlan {
  const minTile = MIN_TILE_PX * dpr;
  const area = {
    x: insets.left,
    y: insets.top,
    w: Math.max(80 * dpr, viewW - insets.left - insets.right),
    h: Math.max(80 * dpr, viewH - insets.top - insets.bottom),
  };
  // +1 tile para a moldura do tabuleiro.
  const fit = Math.min(area.w / (cols + 1), area.h / (rows + 1.2));
  if (fit >= minTile) return { tilePx: Math.min(MAX_TILE_PX * dpr, fit), follow: false, area };
  const minSide = Math.min(area.w, area.h);
  const tilePx = Math.max(minTile, Math.min(44 * dpr, minSide / 9));
  return { tilePx, follow: true, area };
}
