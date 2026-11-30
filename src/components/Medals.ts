import { h, button, formatTime } from './ui';
import { MEDALS } from '../services/achievements';
import { progress } from '../services/state';
import type { Router } from './router';

export function Medals(router: Router): HTMLElement {
  const d = progress.get();
  const records = Object.values(d.levels);
  const totalTime = records.reduce((a, r) => a + r.bestTimeMs, 0);
  return h(
    'div',
    { class: 'screen' },
    h('div', { class: 'screen-title' }, button('', { color: 'white', size: 'round', icon: 'back', label: 'Voltar', onClick: () => router.go('home') }), h('h2', {}, 'Medalhas'), h('div', { style: { width: '60px' } })),
    h(
      'div',
      { class: 'panel' },
      h(
        'div',
        { class: 'stats' },
        h('div', {}, h('b', {}, `${progress.completedCount()}`), 'fases'),
        h('div', {}, h('b', {}, `${progress.totalStars()}`), 'estrelas'),
        h('div', {}, h('b', {}, `${d.totalCoins}`), 'moedas'),
        h('div', {}, h('b', {}, `${Object.keys(d.medals).length}/${MEDALS.length}`), 'medalhas'),
        h('div', {}, h('b', {}, formatTime(totalTime)), 'tempo total'),
        h('div', {}, h('b', {}, `${d.hintsUsed}`), 'dicas'),
      ),
    ),
    h(
      'div',
      { class: 'panel' },
      h('div', { class: 'medal-grid' }, ...MEDALS.map((m) => h('div', { class: `medal${d.medals[m.id] ? '' : ' off'}` }, h('span', { class: 'e' }, m.emoji), h('b', {}, m.name), h('small', {}, m.description)))),
    ),
  );
}
