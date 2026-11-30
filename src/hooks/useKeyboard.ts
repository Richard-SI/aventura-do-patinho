import type { Dir } from '../game/mazes/grid';

export const KEY_TO_DIR: Record<string, Dir> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export interface KeyboardHandlers {
  dir(dir: Dir): void;
  hold(dir: Dir | null): void;
  action(name: 'pause' | 'hint' | 'restart' | 'quack' | 'map'): void;
}

/** Teclado para jogar no computador: setas/WASD, espaço = quack, H = dica, R = reiniciar, Esc/P = pausa, M = mapa. */
export function useKeyboard(h: KeyboardHandlers) {
  const pressed: Dir[] = [];
  const down = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    const dir = KEY_TO_DIR[e.code];
    if (dir) {
      e.preventDefault();
      if (e.repeat) return;
      if (!pressed.includes(dir)) pressed.push(dir);
      h.dir(dir);
      h.hold(dir);
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') h.action('pause');
    else if (e.code === 'KeyH') h.action('hint');
    else if (e.code === 'KeyR') h.action('restart');
    else if (e.code === 'Space') {
      e.preventDefault();
      h.action('quack');
    } else if (e.code === 'KeyM') h.action('map');
  };
  const up = (e: KeyboardEvent) => {
    const dir = KEY_TO_DIR[e.code];
    if (!dir) return;
    const i = pressed.indexOf(dir);
    if (i >= 0) pressed.splice(i, 1);
    h.hold(pressed.length ? pressed[pressed.length - 1] : null);
  };
  const blur = () => {
    pressed.length = 0;
    h.hold(null);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  };
}
