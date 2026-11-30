import Phaser from 'phaser';
import { loadDuckTextures, loadStaticTextures } from '../render/textures';
import { progress } from '../../services/state';
import { bus } from '../EventBus';

/** Prepara todas as texturas (SVG → GPU) uma única vez. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  async create() {
    await Promise.all([loadStaticTextures(this), loadDuckTextures(this, progress.get().skin)]);
    this.scene.launch('fx');
    this.game.registry.set('assets-ready', true);
    this.game.events.emit('assets-ready');
    bus.on('skin:changed', () => void loadDuckTextures(this, progress.get().skin));
  }
}
