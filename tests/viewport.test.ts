import { describe, it, expect } from 'vitest';
import { planViewport, MIN_TILE_PX } from '../src/game/systems/viewport';
import { buildLevel } from '../src/game/levels/buildLevel';

const SCREENS: [string, number, number, boolean][] = [
  ['iPhone SE', 320, 568, false],
  ['Android pequeno', 360, 640, false],
  ['iPhone 13', 390, 844, false],
  ['iPhone deitado', 844, 390, true],
  ['Android deitado', 740, 360, true],
  ['iPad mini', 768, 1024, false],
  ['iPad deitado', 1180, 820, true],
  ['Computador', 1440, 900, true],
];

describe('Diferentes tamanhos de tela', () => {
  it.each(SCREENS)('%s: o labirinto sempre fica legível e dentro da área livre', (_name, w, h, landscape) => {
    const insets = landscape ? { top: 70, bottom: 8, left: Math.min(250, w * 0.3), right: Math.min(170, w * 0.22) } : { top: 70, bottom: Math.min(270, h * 0.36), left: 6, right: 6 };
    for (const n of [1, 10, 33, 66, 100]) {
      const l = buildLevel(n);
      for (const dpr of [1, 2]) {
        const plan = planViewport(w * dpr, h * dpr, { top: insets.top * dpr, bottom: insets.bottom * dpr, left: insets.left * dpr, right: insets.right * dpr }, l.grid.width, l.grid.height, dpr);
        expect(plan.tilePx / dpr).toBeGreaterThanOrEqual(MIN_TILE_PX - 0.001);
        expect(plan.area.x + plan.area.w).toBeLessThanOrEqual(w * dpr + 0.001);
        expect(plan.area.y + plan.area.h).toBeLessThanOrEqual(h * dpr + 0.001);
        if (!plan.follow) {
          expect(plan.tilePx * (l.grid.width + 1)).toBeLessThanOrEqual(plan.area.w + 0.5);
          expect(plan.tilePx * (l.grid.height + 1.2)).toBeLessThanOrEqual(plan.area.h + 0.5);
        }
      }
    }
  });

  it('fases iniciais cabem inteiras na tela de um celular comum', () => {
    for (let n = 1; n <= 8; n++) {
      const l = buildLevel(n);
      expect(planViewport(390, 844, { top: 70, bottom: 270, left: 6, right: 6 }, l.grid.width, l.grid.height).follow, `fase ${n}`).toBe(false);
    }
  });
});
