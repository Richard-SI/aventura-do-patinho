import { h, button, img } from './ui';
import { duckSvg } from '../assets/characters/duck';
import { coinSvg, keySvg, doorSvg, nestSvg, tunnelSvg, timedSvg, chestSvg, critterSvg } from '../assets/ui/items';
import { SKINS } from '../services/shop';
import type { Router } from './router';

export function helpSteps(): HTMLElement {
  const step = (visual: HTMLElement, text: string) => h('div', { class: 'help-step' }, visual, h('span', {}, text));
  const e = (s: string) => h('span', { class: 'big-emoji' }, s);
  return h(
    'div',
    { class: 'help-steps' },
    step(img(duckSvg(SKINS[0], 'happy')), 'Leve o patinho até o ninho!'),
    step(img(nestSvg()), 'O ninho com a bandeirinha é a chegada.'),
    step(e('⬆️'), 'Toque nas setas (ou segure) para andar.'),
    step(e('👆'), 'Deslize o dedo na tela: o patinho corre até a próxima curva.'),
    step(img(coinSvg()), 'Pegue as moedas para ganhar estrelas e comprar roupinhas.'),
    step(e('💡'), 'Está difícil? Toque na lâmpada para ver uma dica.'),
    step(img(keySvg('red')), 'A chave abre a porta da mesma cor.'),
    step(img(doorSvg('red')), 'Portas trancadas precisam de chave.'),
    step(img(tunnelSvg('#9775FA')), 'Entre num túnel e saia no outro da mesma cor.'),
    step(img(timedSvg('mushroom', true)), 'Alguns obstáculos sobem e descem: espere passar!'),
    step(img(chestSvg(false)), 'A chave dourada abre baús de tesouro.'),
    step(img(critterSvg('penguin', 0)), 'Bichinhos passeiam por aí: espere eles darem a volta.'),
    step(e('❄️'), 'No gelo o patinho escorrega até bater em algo.'),
    step(e('⭐'), '1 estrela por chegar, 1 por pegar todas as moedas, 1 por ser rápido. Sem pressa!'),
  );
}

export function Help(router: Router): HTMLElement {
  return h(
    'div',
    { class: 'screen' },
    h('div', { class: 'screen-title' }, button('', { color: 'white', size: 'round', icon: 'back', label: 'Voltar', onClick: () => router.go('home') }), h('h2', {}, 'Como jogar'), h('div', { style: { width: '60px' } })),
    h('div', { class: 'panel' }, helpSteps()),
  );
}
