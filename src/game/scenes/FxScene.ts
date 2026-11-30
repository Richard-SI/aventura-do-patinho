import Phaser from 'phaser';
import type { WorldTheme } from '../../assets/worlds/themes';

/**
 * Camada de efeitos em coordenadas de tela (sem zoom): partículas do clima
 * de cada mundo e confetes da vitória.
 */
export class FxScene extends Phaser.Scene {
  private ambient: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private theme: WorldTheme | null = null;

  constructor() {
    super({ key: 'fx', active: false });
  }

  create() {
    this.events.on('theme', (t: WorldTheme | null) => this.setAmbient(t));
    this.events.on('confetti', () => this.confetti());
    this.scale.on('resize', () => this.ambient && this.setAmbient(this.theme));
  }

  private zone(): Phaser.Types.GameObjects.Particles.EmitZoneData {
    return { type: 'random', source: new Phaser.Geom.Rectangle(0, -20, this.scale.width, 10) } as Phaser.Types.GameObjects.Particles.EmitZoneData;
  }

  setAmbient(t: WorldTheme | null) {
    this.theme = t;
    this.ambient?.destroy();
    this.ambient = null;
    if (!t || t.particles === 'none') return;
    const w = this.scale.width;
    const h = this.scale.height;
    const base = { emitZone: this.zone(), blendMode: 'NORMAL' };
    switch (t.particles) {
      case 'snow':
        this.ambient = this.add.particles(0, 0, 'dot', { ...base, lifespan: 9000, speedY: { min: 30, max: 60 }, speedX: { min: -15, max: 15 }, scale: { min: 0.25, max: 0.6 }, alpha: 0.9, frequency: 160, quantity: 1 });
        break;
      case 'petals':
        this.ambient = this.add.particles(0, 0, 'petal', { ...base, lifespan: 10000, speedY: { min: 25, max: 45 }, speedX: { min: -20, max: 25 }, rotate: { start: 0, end: 360 }, scale: { min: 0.5, max: 0.9 }, tint: [0xffc9de, 0xffffff, 0xfff3bf], alpha: 0.85, frequency: 700 });
        break;
      case 'leaves':
        this.ambient = this.add.particles(0, 0, 'petal', { ...base, lifespan: 10000, speedY: { min: 25, max: 45 }, speedX: { min: -25, max: 25 }, rotate: { start: 0, end: 360 }, scale: { min: 0.6, max: 1 }, tint: [0x8ce99a, 0x69db7c, 0xffd43b], alpha: 0.8, frequency: 800 });
        break;
      case 'bubbles':
        this.ambient = this.add.particles(0, 0, 'dot', { emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, h + 10, w, 10) } as Phaser.Types.GameObjects.Particles.EmitZoneData, lifespan: 9000, speedY: { min: -50, max: -25 }, speedX: { min: -8, max: 8 }, scale: { min: 0.3, max: 0.8 }, alpha: { start: 0.5, end: 0 }, frequency: 600 });
        break;
      case 'sparkles':
        this.ambient = this.add.particles(0, 0, 'sparkle', { emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, w, h) } as Phaser.Types.GameObjects.Particles.EmitZoneData, lifespan: 1800, scale: { start: 0, end: 0.35, ease: 'Sine.easeInOut' }, alpha: { start: 0.9, end: 0 }, frequency: 450, tint: [0xffffff, 0xfff3bf, 0xe5dbff] });
        break;
    }
    this.ambient?.setDepth(-1);
  }

  confetti() {
    const w = this.scale.width;
    const colors = [0xff6b6b, 0xffd43b, 0x51cf66, 0x4dabf7, 0xb197fc, 0xff8fa3];
    const em = this.add.particles(0, 0, 'confetti', {
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, -30, w, 10) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
      lifespan: 3200,
      speedY: { min: 180, max: 380 },
      speedX: { min: -120, max: 120 },
      rotate: { start: 0, end: 720 },
      scale: { min: 0.7, max: 1.3 },
      gravityY: 200,
      tint: colors,
      quantity: 6,
      frequency: 30,
    });
    this.time.delayedCall(1400, () => em.stop());
    this.time.delayedCall(5000, () => em.destroy());
  }
}
