import Phaser from 'phaser';
import { duckSvg, hatSvg, DUCK_FRAMES } from '../../assets/characters/duck';
import * as items from '../../assets/ui/items';
import { HATS, skinById } from '../../services/shop';

/** Converte uma string SVG em textura do Phaser (sem arquivos externos: funciona offline). */
function addSvg(scene: Phaser.Scene, key: string, svg: string): Promise<void> {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addImage(key, img);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

export async function loadDuckTextures(scene: Phaser.Scene, skinId: string) {
  const skin = skinById(skinId);
  await Promise.all(DUCK_FRAMES.map((f) => addSvg(scene, `duck-${f}`, duckSvg(skin, f))));
}

export async function loadStaticTextures(scene: Phaser.Scene) {
  const jobs: Promise<void>[] = [];
  const add = (k: string, s: string) => jobs.push(addSvg(scene, k, s));
  for (const h of HATS) {
    const s = hatSvg(h.id);
    if (s) add(`hat-${h.id}`, s);
  }
  add('coin', items.coinSvg());
  for (const c of Object.keys(items.KEY_HEX)) {
    add(`key-${c}`, items.keySvg(c));
    if (c !== 'gold') add(`door-${c}`, items.doorSvg(c));
  }
  add('chest', items.chestSvg(false));
  add('chest-open', items.chestSvg(true));
  add('nest', items.nestSvg());
  items.TUNNEL_HEX.forEach((c, i) => add(`tunnel-${i}`, items.tunnelSvg(c)));
  for (const k of ['mushroom', 'snowman', 'cloud', 'spring'] as const) {
    add(`timed-${k}-up`, items.timedSvg(k, true));
    add(`timed-${k}-down`, items.timedSvg(k, false));
  }
  for (const k of ['penguin', 'bee', 'frog'] as const) {
    add(`critter-${k}-0`, items.critterSvg(k, 0));
    add(`critter-${k}-1`, items.critterSvg(k, 1));
  }
  add('star', items.starSvg(true));
  add('star-empty', items.starSvg(false));
  add('footprint', items.footprintSvg());
  add('sparkle', items.sparkleSvg());
  await Promise.all(jobs);

  // Partículas simples desenhadas com Graphics.
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff).fillCircle(8, 8, 8);
  g.generateTexture('dot', 16, 16);
  g.clear();
  g.fillStyle(0xffffff).fillRoundedRect(0, 0, 14, 8, 3);
  g.generateTexture('confetti', 14, 8);
  g.clear();
  g.fillStyle(0xffffff).fillEllipse(10, 6, 20, 12);
  g.generateTexture('petal', 20, 12);
  g.clear();
  g.fillStyle(0xffffff, 1).fillCircle(32, 32, 30);
  g.generateTexture('glow', 64, 64);
  g.destroy();
}
