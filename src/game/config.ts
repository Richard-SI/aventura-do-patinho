import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { FxScene } from './scenes/FxScene';

/** Densidade de pixels usada (até 2x para manter o desempenho em celulares). */
export const DPR = Math.min(window.devicePixelRatio || 1, 2);

/**
 * O canvas é criado em resolução nativa (css × DPR) e exibido com zoom 1/DPR,
 * deixando tudo nítido em telas retina sem custo extra de lógica.
 */
export function createGame(parent: HTMLElement): Phaser.Game {
  const w = parent.clientWidth || window.innerWidth;
  const h = parent.clientHeight || window.innerHeight;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    transparent: true,
    scale: { mode: Phaser.Scale.NONE, width: Math.round(w * DPR), height: Math.round(h * DPR), zoom: 1 / DPR },
    render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
    input: { keyboard: false },
    audio: { noAudio: true },
    banner: false,
    scene: [BootScene, GameScene, FxScene],
  });
  game.registry.set('dpr', DPR);
  const onResize = () => {
    const cw = parent.clientWidth || window.innerWidth;
    const ch = parent.clientHeight || window.innerHeight;
    game.scale.resize(Math.round(cw * DPR), Math.round(ch * DPR));
  };
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);
  return game;
}
