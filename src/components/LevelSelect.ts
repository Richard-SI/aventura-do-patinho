import { h, button, img } from './ui';
import { WORLDS } from '../game/levels/worlds';
import { starSvg, coinSvg } from '../assets/ui/items';
import { duckSvg } from '../assets/characters/duck';
import { skinById } from '../services/shop';
import { progress } from '../services/state';
import { audio } from '../services/audio';
import { ICONS } from '../assets/ui/icons';
import type { Router } from './router';
import type { Backdrop } from './Backdrop';

/** 10 mundos × 10 fases, com fases liberadas, concluídas e estrelas. */
export function LevelSelect(router: Router, backdrop: Backdrop, startWorld?: number): HTMLElement {
  const d = progress.get();
  let world = startWorld ?? Math.ceil(Math.min(100, d.unlocked) / 10);
  const card = h('div', { class: 'world-card' });
  const grid = h('div', { class: 'level-grid' });
  const dots = h('div', { class: 'dots' });
  const prev = button('', { color: 'yellow', size: 'round', icon: 'back', label: 'Mundo anterior', onClick: () => show(world - 1) });
  const next = button('', { color: 'yellow', size: 'round', icon: 'next', label: 'Próximo mundo', onClick: () => show(world + 1) });
  const starImg = starSvg();
  const starEmpty = starSvg(false);
  const duckling = duckSvg(skinById(d.skin), 'idle', 96);

  const worldUnlocked = (w: number) => d.unlocked >= (w - 1) * 10 + 1;

  function show(w: number) {
    if (w < 1 || w > 10) return;
    world = w;
    backdrop.setWorld(w);
    const info = WORLDS[w - 1];
    const stars = progress.starsInWorld(w);
    card.replaceChildren(
      h('div', { class: 'emoji' }, info.emoji),
      h('h3', {}, `Mundo ${w} — ${info.name}`),
      h('p', {}, info.description),
      h('div', { class: 'stars' }, `⭐ ${stars}/30`, worldUnlocked(w) ? '' : ' · 🔒 Bloqueado'),
    );
    prev.disabled = w === 1;
    next.disabled = w === 10;
    dots.replaceChildren(
      ...WORLDS.map((wi) => {
        const b = h('button', { class: `${wi.id === w ? 'on' : ''} ${worldUnlocked(wi.id) ? '' : 'locked'}`, type: 'button', 'aria-label': `Mundo ${wi.id}` });
        b.addEventListener('click', () => show(wi.id));
        return b;
      }),
    );
    const current = progress.continueLevel();
    grid.replaceChildren(
      ...Array.from({ length: 10 }, (_, i) => {
        const n = (w - 1) * 10 + i + 1;
        const rec = d.levels[n];
        const unlocked = progress.isUnlocked(n);
        const isCurrent = unlocked && !rec && n === current;
        const b = h('button', {
          class: `level-btn${!unlocked ? ' locked' : ''}${isCurrent ? ' current' : ''}`,
          type: 'button',
          'aria-label': unlocked ? `Fase ${n}${rec ? `, ${rec.stars} estrelas` : ''}` : `Fase ${n} bloqueada`,
        });
        if (!unlocked) b.innerHTML = ICONS.lock;
        else b.append(String(n));
        if (rec) b.append(h('div', { class: 'mini-stars' }, ...[1, 2, 3].map((s) => img(s <= rec.stars ? starImg : starEmpty))));
        if (isCurrent) b.append(img(duckling, 'duckling'));
        b.addEventListener('click', () => {
          audio.unlock();
          if (!unlocked) {
            audio.play('locked');
            b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 240 });
            return;
          }
          audio.play('click');
          router.play(n);
        });
        return b;
      }),
    );
  }

  // Deslizar para trocar de mundo.
  let sx = 0;
  const root = h(
    'div',
    { class: 'screen select' },
    h('div', { class: 'screen-title' }, button('', { color: 'white', size: 'round', icon: 'home', label: 'Início', onClick: () => router.go('home') }), h('h2', {}, 'Fases'), h('div', { class: 'pill' }, img(coinSvg(), 'ico'), String(d.wallet))),
    h('div', { class: 'world-nav' }, prev, card, next),
    dots,
    grid,
  );
  root.addEventListener('pointerdown', (e) => (sx = e.clientX));
  root.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 80 && !(e.target as HTMLElement).closest('.level-btn')) show(world + (dx < 0 ? 1 : -1));
  });
  show(world);
  return root;
}
