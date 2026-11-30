import { h, button, img } from './ui';
import { duckSvg, hatSvg } from '../assets/characters/duck';
import { coinSvg, starSvg } from '../assets/ui/items';
import { skinById } from '../services/shop';
import { progress } from '../services/state';
import { audio } from '../services/audio';
import type { Router } from './router';

export function Home(router: Router): HTMLElement {
  const d = progress.get();
  const next = progress.continueLevel();
  const last = Math.min(d.lastPlayed, d.unlocked);
  const hero = h('div', { class: 'hero', role: 'img', 'aria-label': 'Patinho' }, img(duckSvg(skinById(d.skin), 'idle')));
  const hat = hatSvg(d.hat);
  if (hat) hero.append(img(hat));
  hero.addEventListener('click', () => {
    audio.unlock();
    audio.play('quack');
    const i = hero.querySelector('img')!;
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(duckSvg(skinById(d.skin), 'happy'));
    setTimeout(() => (i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(duckSvg(skinById(d.skin), 'idle'))), 500);
  });

  const isNew = progress.completedCount() === 0;
  return h(
    'div',
    { class: 'screen home' },
    h(
      'div',
      { class: 'top' },
      h('div', { class: 'pill', title: 'Estrelas' }, img(starSvg(), 'ico'), String(progress.totalStars())),
      h('div', { class: 'pill', title: 'Moedas' }, img(coinSvg(), 'ico'), String(d.wallet)),
    ),
    h('div', { class: 'logo' }, h('h1', { class: 'logo-title' }, 'Aventura', h('small', {}, 'do Patinho')), hero),
    h(
      'div',
      { class: 'menu' },
      button('JOGAR', { size: 'big', icon: 'play', wide: true, onClick: () => router.play(isNew ? 1 : next) }),
      isNew ? null : button(`CONTINUAR · Fase ${last}`, { color: 'yellow', wide: true, icon: 'next', onClick: () => router.play(last) }),
      button('SELECIONAR FASES', { color: 'blue', wide: true, icon: 'map', onClick: () => router.go('select') }),
      h(
        'div',
        { class: 'row' },
        button('Visual', { color: 'pink', icon: 'shirt', label: 'Guarda-roupa do patinho', onClick: () => router.go('wardrobe') }),
        button('Medalhas', { color: 'orange', icon: 'medal', onClick: () => router.go('medals') }),
      ),
      h(
        'div',
        { class: 'row' },
        button('CONFIGURAÇÕES', { color: 'purple', icon: 'gear', onClick: () => router.go('settings') }),
        button('', { color: 'white', size: 'round', icon: 'help', label: 'Como jogar', onClick: () => router.go('help') }),
      ),
    ),
  );
}
