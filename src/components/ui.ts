import { ICONS } from '../assets/ui/icons';
import { audio } from '../services/audio';

type Child = Node | string | null | undefined | false;

/** Criador de elementos minimalista (sem framework: carregamento rápido). */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'html') el.innerHTML = String(v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else el.setAttribute(k, String(v));
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
}

export function icon(name: keyof typeof ICONS): HTMLElement {
  const span = document.createElement('span');
  span.style.display = 'contents';
  span.innerHTML = ICONS[name];
  return span;
}

export interface BtnOpts {
  color?: 'green' | 'yellow' | 'blue' | 'purple' | 'orange' | 'pink' | 'red' | 'white';
  icon?: keyof typeof ICONS;
  size?: 'big' | 'round' | 'round small';
  wide?: boolean;
  label?: string;
  onClick: () => void;
  disabled?: boolean;
}

/** Botão infantil: grande, com som de clique e alvo de toque generoso. */
export function button(text: string, o: BtnOpts): HTMLButtonElement {
  const cls = ['btn', o.color && o.color !== 'green' ? o.color : '', o.size ?? '', o.wide ? 'wide' : ''].filter(Boolean).join(' ');
  const b = h('button', { class: cls, type: 'button', 'aria-label': o.label ?? text, title: o.label ?? text, disabled: o.disabled }, o.icon ? icon(o.icon) : null, text ? h('span', {}, text) : null);
  b.addEventListener('click', () => {
    audio.unlock();
    audio.play('click');
    o.onClick();
  });
  return b;
}

export function svgDataUrl(svg: string) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function img(svg: string, cls = '', alt = '') {
  return h('img', { src: svgDataUrl(svg), class: cls, alt, draggable: 'false' });
}

export function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function toggle(on: boolean, onChange: (v: boolean) => void, label: string) {
  const t = h('button', { class: `toggle${on ? ' on' : ''}`, type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': label });
  t.addEventListener('click', () => {
    const v = !t.classList.contains('on');
    t.classList.toggle('on', v);
    t.setAttribute('aria-checked', String(v));
    audio.play('click');
    onChange(v);
  });
  return t;
}
