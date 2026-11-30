import { h, icon, img } from './ui';
import { duckSvg } from '../assets/characters/duck';
import { skinById } from '../services/shop';
import { progress } from '../services/state';
import { useHold } from '../hooks/useHold';
import { bus } from '../game/EventBus';
import { audio } from '../services/audio';
import type { Dir } from '../game/mazes/grid';

/**
 * Setas direcionais grandes. Tocar = 1 passo; segurar = continua andando.
 * Vários dedos são aceitos (a última seta tocada vale).
 */
export function DPad(): { el: HTMLElement; destroy: () => void } {
  const held: Dir[] = [];
  const offs: (() => void)[] = [];
  const el = h('div', { class: 'dpad', role: 'group', 'aria-label': 'Setas de movimento' }, h('div', { class: 'hub' }, img(duckSvg(skinById(progress.get().skin), 'idle', 64))));
  const labels: Record<Dir, string> = { up: 'Cima', down: 'Baixo', left: 'Esquerda', right: 'Direita' };
  for (const dir of ['up', 'left', 'right', 'down'] as Dir[]) {
    const b = h('button', { class: dir, type: 'button', 'aria-label': labels[dir] }, icon(dir));
    offs.push(
      useHold(
        b,
        () => {
          audio.unlock();
          held.push(dir);
          bus.emit('input:dir', { dir });
          bus.emit('input:hold', { dir });
        },
        () => {
          const i = held.indexOf(dir);
          if (i >= 0) held.splice(i, 1);
          bus.emit('input:hold', { dir: held.length ? held[held.length - 1] : null });
        },
      ),
    );
    el.append(b);
  }
  return { el, destroy: () => offs.forEach((o) => o()) };
}

/** Converte o deslocamento do joystick em direção (zona morta no centro). */
export function joystickDir(dx: number, dy: number, dead: number): Dir | null {
  if (Math.hypot(dx, dy) < dead) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** Joystick virtual: arraste o botão amarelo para qualquer direção. */
export function Joystick(): { el: HTMLElement; destroy: () => void } {
  const knob = h('div', { class: 'knob' });
  const el = h('div', { class: 'joystick', role: 'application', 'aria-label': 'Joystick' }, knob);
  let pid: number | null = null;
  let cur: Dir | null = null;
  const center = () => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, R: r.width / 2 };
  };
  const move = (e: PointerEvent) => {
    if (pid !== e.pointerId) return;
    const c = center();
    let dx = e.clientX - c.x;
    let dy = e.clientY - c.y;
    const len = Math.hypot(dx, dy);
    const max = c.R * 0.55;
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const d = joystickDir(dx, dy, c.R * 0.18);
    if (d !== cur) {
      cur = d;
      if (d) bus.emit('input:dir', { dir: d });
      bus.emit('input:hold', { dir: d });
    }
  };
  const end = (e: PointerEvent) => {
    if (pid !== e.pointerId) return;
    pid = null;
    cur = null;
    knob.style.transform = '';
    bus.emit('input:hold', { dir: null });
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    pid = e.pointerId;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* ok */
    }
    move(e);
  });
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  return { el, destroy: () => undefined };
}
