// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { detectSwipe } from '../src/hooks/useSwipe';
import { useHold } from '../src/hooks/useHold';
import { useKeyboard } from '../src/hooks/useKeyboard';
import { joystickDir } from '../src/components/Controls';

const t0 = { x: 100, y: 100, t: 0 };

describe('Controles touch', () => {
  it('reconhece deslizes nas 4 direções, tolerante e sem exigir precisão', () => {
    expect(detectSwipe(t0, { x: 180, y: 110, t: 300 })).toBe('right');
    expect(detectSwipe(t0, { x: 30, y: 85, t: 300 })).toBe('left');
    expect(detectSwipe(t0, { x: 95, y: 20, t: 900 })).toBe('up');
    expect(detectSwipe(t0, { x: 120, y: 200, t: 400 })).toBe('down');
  });

  it('ignora toques curtos, diagonais ambíguas e gestos muito lentos', () => {
    expect(detectSwipe(t0, { x: 110, y: 105, t: 100 })).toBeNull();
    expect(detectSwipe(t0, { x: 160, y: 160, t: 200 })).toBeNull();
    expect(detectSwipe(t0, { x: 200, y: 100, t: 5000 })).toBeNull();
  });

  it('joystick: zona morta no centro e direção dominante', () => {
    expect(joystickDir(3, 2, 10)).toBeNull();
    expect(joystickDir(30, 10, 10)).toBe('right');
    expect(joystickDir(-5, -40, 10)).toBe('up');
    expect(joystickDir(-40, 20, 10)).toBe('left');
  });

  it('botão segurável: dispara ao tocar e solta ao levantar o dedo', () => {
    const b = document.createElement('button');
    const press = vi.fn();
    const release = vi.fn();
    useHold(b, press, release);
    b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }));
    expect(press).toHaveBeenCalledTimes(1);
    expect(b.classList.contains('pressed')).toBe(true);
    // Um segundo dedo no mesmo botão não dispara de novo.
    b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2, bubbles: true }));
    expect(press).toHaveBeenCalledTimes(1);
    b.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
    expect(release).toHaveBeenCalledTimes(1);
    expect(b.classList.contains('pressed')).toBe(false);
    // Toque cancelado pelo sistema também solta.
    b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, bubbles: true }));
    b.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 3, bubbles: true }));
    expect(release).toHaveBeenCalledTimes(2);
  });

  it('teclado: setas/WASD andam e seguram; atalhos funcionam', () => {
    const dir = vi.fn();
    const hold = vi.fn();
    const action = vi.fn();
    const off = useKeyboard({ dir, hold, action });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }));
    expect(dir).toHaveBeenNthCalledWith(1, 'up');
    expect(dir).toHaveBeenNthCalledWith(2, 'right');
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }));
    expect(hold).toHaveBeenLastCalledWith('up');
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' }));
    expect(hold).toHaveBeenLastCalledWith(null);
    for (const code of ['Space', 'KeyH', 'KeyR', 'Escape', 'KeyM']) window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    expect(action.mock.calls.map((c) => c[0])).toEqual(['quack', 'hint', 'restart', 'pause', 'map']);
    off();
  });
});
