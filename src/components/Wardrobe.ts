import { h, button, img, svgDataUrl } from './ui';
import { duckSvg, hatSvg } from '../assets/characters/duck';
import { coinSvg } from '../assets/ui/items';
import { SKINS, HATS, skinById } from '../services/shop';
import { progress } from '../services/state';
import { audio } from '../services/audio';
import { awardMedals } from '../services/achievements';
import { bus } from '../game/EventBus';
import type { Router } from './router';

/** Guarda-roupa: cores e chapéus comprados com moedas do jogo. */
export function Wardrobe(router: Router): HTMLElement {
  const root = h('div', { class: 'screen' });
  const render = () => {
    const d = progress.get();
    const coin = coinSvg();
    const preview = h('div', { class: 'wardrobe-preview' }, img(duckSvg(skinById(d.skin), 'happy')));
    const hs = hatSvg(d.hat);
    if (hs) preview.append(img(hs));

    const buy = (price: number, owned: boolean, apply: () => void, own: () => void) => {
      if (owned) {
        apply();
        audio.play('pop');
      } else if (progress.spend(price)) {
        own();
        apply();
        audio.play('chest');
      } else {
        audio.play('locked');
        return;
      }
      render();
    };

    const skins = SKINS.map((s) => {
      const owned = d.ownedSkins.includes(s.id) || (s.requiresLevel ? !!d.levels[s.requiresLevel] : s.price === 0);
      const locked = !!s.requiresLevel && !d.levels[s.requiresLevel];
      const el = h(
        'button',
        { class: `shop-item${d.skin === s.id ? ' on' : ''}${locked ? ' locked' : ''}`, type: 'button', 'aria-label': s.name },
        h('img', { src: svgDataUrl(duckSvg(s, 'idle', 96)), alt: '' }),
        h('div', {}, s.name),
        locked ? h('div', { class: 'price' }, '🏆 Fase 100') : owned ? h('div', {}, d.skin === s.id ? '✅' : 'Usar') : h('div', { class: 'price' }, img(coin), String(s.price)),
      );
      el.addEventListener('click', () => {
        if (locked) return audio.play('locked');
        buy(s.price, owned, () => progress.update((x) => (x.skin = s.id)), () => progress.update((x) => x.ownedSkins.push(s.id)));
        bus.emit('skin:changed');
      });
      return el;
    });
    const hats = HATS.map((ht) => {
      const owned = d.ownedHats.includes(ht.id) || ht.price === 0;
      const svg = hatSvg(ht.id, 96);
      const el = h(
        'button',
        { class: `shop-item${d.hat === ht.id ? ' on' : ''}`, type: 'button', 'aria-label': ht.name },
        svg ? h('img', { src: svgDataUrl(svg), alt: '' }) : h('span', { class: 'emoji' }, ht.emoji),
        h('div', {}, ht.name),
        owned ? h('div', {}, d.hat === ht.id ? '✅' : 'Usar') : h('div', { class: 'price' }, img(coin), String(ht.price)),
      );
      el.addEventListener('click', () =>
        buy(ht.price, owned, () => progress.update((x) => {
          x.hat = ht.id;
          awardMedals(x);
        }), () => progress.update((x) => x.ownedHats.push(ht.id))),
      );
      return el;
    });

    root.replaceChildren(
      h('div', { class: 'screen-title' }, button('', { color: 'white', size: 'round', icon: 'back', label: 'Voltar', onClick: () => router.go('home') }), h('h2', {}, 'Visual'), h('div', { class: 'pill' }, img(coin, 'ico'), String(d.wallet))),
      preview,
      h('div', { class: 'panel' }, h('h3', {}, '🎨 Cores'), h('div', { class: 'shop-grid' }, ...skins)),
      h('div', { class: 'panel' }, h('h3', {}, '🎩 Chapéus e acessórios'), h('div', { class: 'shop-grid' }, ...hats)),
    );
  };
  render();
  return root;
}
