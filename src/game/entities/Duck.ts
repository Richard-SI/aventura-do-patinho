import Phaser from 'phaser';
import type { Dir } from '../mazes/grid';
import type { DuckFrame } from '../../assets/characters/duck';

/**
 * O patinho: sombra + corpo (quadros SVG) + chapéu, com animações de
 * caminhar, parar (piscar), comemorar, entrar na saída e reagir a obstáculos.
 */
export class Duck extends Phaser.GameObjects.Container {
  private body_: Phaser.GameObjects.Image;
  private hat: Phaser.GameObjects.Image | null = null;
  private inner: Phaser.GameObjects.Container;
  private shadow: Phaser.GameObjects.Ellipse;
  private walkTimer = 0;
  private walkFrame = 0;
  private walking = false;
  private blinkTimer: Phaser.Time.TimerEvent;
  private idleSince = 0;
  private frameLock = 0;
  private baseScale: number;
  facing: Dir = 'right';

  constructor(scene: Phaser.Scene, x: number, y: number, private T: number, hatId: string) {
    super(scene, x, y);
    // Textura 256x288 = quadro de 128x144 unidades.
    this.baseScale = (T * 1.25) / 256;
    this.shadow = scene.add.ellipse(0, T * 0.32, T * 0.7, T * 0.2, 0x000000, 0.18);
    this.inner = scene.add.container(0, 0);
    this.body_ = scene.add.image(0, 0, 'duck-idle').setOrigin(0.5, 0.92).setScale(this.baseScale);
    this.inner.add(this.body_);
    this.inner.y = T * 0.36;
    if (hatId !== 'nenhum' && scene.textures.exists(`hat-${hatId}`)) {
      this.hat = scene.add.image(0, 0, `hat-${hatId}`).setOrigin(0.5, 0.92).setScale(this.baseScale);
      this.inner.add(this.hat);
    }
    this.add([this.shadow, this.inner]);
    scene.add.existing(this);

    this.blinkTimer = scene.time.addEvent({
      delay: 2600,
      loop: true,
      callback: () => {
        if (this.walking || this.frameLock > scene.time.now) return;
        this.setFrame('blink');
        scene.time.delayedCall(140, () => !this.walking && this.frameLock < scene.time.now && this.setFrame(this.isSleepy() ? 'sleep' : 'idle'));
      },
    });
    this.idleSince = scene.time.now;
  }

  private isSleepy() {
    return this.scene.time.now - this.idleSince > 20000;
  }

  setFrame(f: DuckFrame) {
    this.body_.setTexture(`duck-${f}`);
  }

  face(dir: Dir) {
    this.facing = dir;
    if (dir === 'left') this.inner.scaleX = -1;
    else if (dir === 'right') this.inner.scaleX = 1;
  }

  startWalk() {
    this.walking = true;
    this.idleSince = this.scene.time.now;
  }

  stopWalk() {
    this.walking = false;
    this.idleSince = this.scene.time.now;
    this.inner.y = this.T * 0.36;
    this.inner.angle = 0;
    if (this.frameLock < this.scene.time.now) this.setFrame('idle');
  }

  update(dt: number) {
    if (this.walking) {
      this.walkTimer += dt;
      if (this.walkTimer > 85) {
        this.walkTimer = 0;
        this.walkFrame ^= 1;
        this.setFrame(this.walkFrame ? 'walk1' : 'walk2');
        this.inner.y = this.T * 0.36 - (this.walkFrame ? this.T * 0.05 : 0);
        this.inner.angle = this.walkFrame ? -4 : 4;
      }
    } else if (this.isSleepy() && this.frameLock < this.scene.time.now && this.body_.texture.key === 'duck-idle') {
      this.setFrame('sleep');
    }
  }

  /** Esbarrou numa parede/porta: cara de surpresa e "tremidinha". */
  bump(dir: Dir) {
    this.idleSince = this.scene.time.now;
    this.frameLock = this.scene.time.now + 380;
    this.setFrame('oops');
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    const ox = this.x;
    const oy = this.y;
    this.scene.tweens.add({
      targets: this,
      x: ox + d[0] * this.T * 0.12,
      y: oy + d[1] * this.T * 0.12,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => this.setPosition(ox, oy),
    });
    this.scene.tweens.add({ targets: this.inner, scaleY: 0.85, duration: 80, yoyo: true });
    this.scene.time.delayedCall(380, () => !this.walking && this.setFrame('idle'));
  }

  /** Grasnar: pulinho feliz. */
  quack() {
    this.idleSince = this.scene.time.now;
    this.frameLock = this.scene.time.now + 500;
    this.setFrame('happy');
    this.scene.tweens.add({ targets: this.inner, y: this.T * 0.36 - this.T * 0.3, duration: 160, yoyo: true, ease: 'Quad.easeOut' });
    this.scene.time.delayedCall(500, () => !this.walking && this.setFrame('idle'));
  }

  celebrate(loops = 3) {
    this.walking = false;
    this.frameLock = Number.MAX_SAFE_INTEGER;
    this.setFrame('happy');
    this.scene.tweens.add({
      targets: this.inner,
      y: this.T * 0.36 - this.T * 0.45,
      duration: 220,
      yoyo: true,
      repeat: loops - 1,
      ease: 'Quad.easeOut',
    });
    this.scene.tweens.add({ targets: this.inner, angle: { from: -8, to: 8 }, duration: 220, yoyo: true, repeat: loops - 1 });
  }

  /** Teletransporte pelo túnel: encolhe girando e reaparece. */
  teleport(toX: number, toY: number, onDone: () => void) {
    this.scene.tweens.add({
      targets: this,
      scale: 0.05,
      angle: 360,
      duration: 260,
      ease: 'Back.easeIn',
      onComplete: () => {
        this.setPosition(toX, toY);
        this.scene.tweens.add({ targets: this, scale: 1, angle: 0, duration: 300, ease: 'Back.easeOut', onComplete: onDone });
      },
    });
  }

  resetAnim() {
    this.frameLock = 0;
    this.walking = false;
    this.setFrame('idle');
  }

  destroy(fromScene?: boolean) {
    this.blinkTimer?.remove();
    super.destroy(fromScene);
  }
}
