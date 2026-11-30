import Phaser from 'phaser';
import { bus, type Insets } from '../EventBus';
import { buildLevel } from '../levels/buildLevel';
import { themeFor, type WorldTheme } from '../../assets/worlds/themes';
import { renderMaze, baseTileSize } from '../render/MazeRenderer';
import { Duck } from '../entities/Duck';
import { GameSession, computeStars, type SessionEvent } from '../systems/GameSession';
import { applyMove } from '../systems/rules';
import { planViewport } from '../systems/viewport';
import { DELTA, DIRS, OPPOSITE, Tile, type Dir, type Point } from '../mazes/grid';
import type { Level } from '../levels/types';
import { audio, vibrate } from '../../services/audio';
import { progress } from '../../services/state';
import { TUNNEL_HEX } from '../../assets/ui/items';

const STEP_MS = 150;
const SLIDE_MS = 85;

interface CritterRt {
  sprite: Phaser.GameObjects.Image;
  path: Point[];
  idx: number;
  dir: 1 | -1;
  t: number;
  stepMs: number;
  moving: boolean;
  frameT: number;
  frame: 0 | 1;
}

const KEY_NAMES: Record<string, string> = { red: 'vermelha', blue: 'azul', green: 'verde', purple: 'roxa' };

export class GameScene extends Phaser.Scene {
  level!: Level;
  theme!: WorldTheme;
  session!: GameSession;
  T = 56;
  pad = 0;
  duck!: Duck;
  private moving = false;
  private paused = false;
  private won = false;
  private held: Dir | null = null;
  private queued: Dir | null = null;
  private runDir: Dir | null = null;
  private runSteps = 0;
  private coinSprites = new Map<number, Phaser.GameObjects.Image>();
  private keySprites = new Map<number, Phaser.GameObjects.Image>();
  private doorSprites = new Map<number, Phaser.GameObjects.Image>();
  private chestSprites = new Map<number, Phaser.GameObjects.Image>();
  private goldKeySprite: Phaser.GameObjects.Image | null = null;
  private timedSprites: { s: Phaser.GameObjects.Image; open: boolean; x: number; y: number }[] = [];
  private critters: CritterRt[] = [];
  private footLayer!: Phaser.GameObjects.Layer;
  private hintLayer!: Phaser.GameObjects.Layer;
  private insets: Insets = { top: 80, bottom: 200, left: 0, right: 0 };
  private overview = false;
  private hudTimer = 0;
  private trailHistory: Point[] = [];
  private unsub: (() => void)[] = [];
  private mazeSize = { w: 0, h: 0 };

  constructor() {
    super('game');
  }

  init(data: { level: number; insets?: Insets }) {
    this.level = buildLevel(data.level);
    this.theme = themeFor(this.level.world);
    if (data.insets) this.insets = data.insets;
    this.moving = false;
    this.paused = false;
    this.won = false;
    this.held = null;
    this.queued = null;
    this.runDir = null;
    this.overview = false;
    this.coinSprites.clear();
    this.keySprites.clear();
    this.doorSprites.clear();
    this.chestSprites.clear();
    this.timedSprites = [];
    this.critters = [];
    this.goldKeySprite = null;
    this.trailHistory = [];
    this.lockedToastShown = false;
    this.holdCooldown = 0;
  }

  /** Centro (em coordenadas do mundo) de um tile. */
  tx(x: number) {
    return this.pad + x * this.T + this.T / 2;
  }
  ty(y: number) {
    return this.pad + y * this.T + this.T / 2;
  }

  create() {
    const L = this.level;
    const dpr = (this.registry.get('dpr') as number) || 1;
    const ins = this.insets;
    const plan0 = planViewport(this.scale.width, this.scale.height, { top: ins.top * dpr, bottom: ins.bottom * dpr, left: ins.left * dpr, right: ins.right * dpr }, L.grid.width, L.grid.height, dpr);
    this.T = baseTileSize(L, plan0.tilePx);
    const T = this.T;
    const maze = renderMaze(this, L, this.theme, T);
    this.pad = maze.pad;
    this.mazeSize = { w: maze.width, h: maze.height };
    this.session = new GameSession(L);

    this.footLayer = this.add.layer();
    this.hintLayer = this.add.layer();

    // Saída (ninho).
    const nest = this.add.image(this.tx(L.exit.x), this.ty(L.exit.y), 'nest').setDisplaySize(T * 1.05, T * 1.05);
    this.tweens.add({ targets: nest, scale: nest.scale * 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const glow = this.add.image(nest.x, nest.y, 'glow').setDisplaySize(T * 1.6, T * 1.6).setTint(0xfff3bf).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.1, duration: 900, yoyo: true, repeat: -1 });
    glow.setDepth(-1);

    // Túneis.
    L.tunnels.forEach((t, i) => {
      for (const p of [t.a, t.b]) {
        const s = this.add.image(this.tx(p.x), this.ty(p.y), `tunnel-${i % TUNNEL_HEX.length}`).setDisplaySize(T * 0.95, T * 0.95);
        this.tweens.add({ targets: s, scaleX: s.scaleX * 1.06, scaleY: s.scaleY * 0.94, duration: 600, yoyo: true, repeat: -1 });
      }
    });

    // Portas.
    L.doors.forEach((d, i) => {
      this.doorSprites.set(i, this.add.image(this.tx(d.x), this.ty(d.y), `door-${d.color}`).setDisplaySize(T * 0.98, T * 0.98));
    });

    // Chaves.
    L.keys.forEach((k, i) => {
      const s = this.add.image(this.tx(k.x), this.ty(k.y), `key-${k.color}`).setDisplaySize(T * 0.85, T * 0.85);
      this.tweens.add({ targets: s, y: s.y - T * 0.1, angle: { from: -8, to: 8 }, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.keySprites.set(i, s);
    });
    if (L.goldKey) {
      const s = this.add.image(this.tx(L.goldKey.x), this.ty(L.goldKey.y), 'key-gold').setDisplaySize(T * 0.85, T * 0.85);
      this.tweens.add({ targets: s, y: s.y - T * 0.1, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.goldKeySprite = s;
    }
    L.chests.forEach((c, i) => this.chestSprites.set(i, this.add.image(this.tx(c.x), this.ty(c.y), 'chest').setDisplaySize(T * 0.92, T * 0.92)));

    // Moedas.
    L.coins.forEach((c, i) => {
      const s = this.add.image(this.tx(c.x), this.ty(c.y), 'coin').setDisplaySize(T * 0.62, T * 0.62);
      this.tweens.add({ targets: s, scaleX: { from: s.scaleX, to: s.scaleX * 0.35 }, duration: 600 + (i % 3) * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.coinSprites.set(i, s);
    });

    // Obstáculos que sobem e descem.
    L.timed.forEach((t) => {
      const open = this.session.isTimedOpen(t.x, t.y);
      const s = this.add.image(this.tx(t.x), this.ty(t.y), `timed-${this.theme.timedKind}-${open ? 'down' : 'up'}`).setDisplaySize(T * 0.95, T * 0.95);
      this.timedSprites.push({ s, open, x: t.x, y: t.y });
    });

    // Bichinhos passeando.
    L.patrollers.forEach((p) => {
      const s = this.add.image(this.tx(p.path[0].x), this.ty(p.path[0].y), `critter-${this.theme.critter}-0`).setDisplaySize(T * 0.85, T * 0.85);
      this.critters.push({ sprite: s, path: p.path, idx: 0, dir: 1, t: 0, stepMs: p.stepMs, moving: false, frameT: 0, frame: 0 });
    });

    // Patinho.
    const save = progress.get();
    this.duck = new Duck(this, this.tx(L.start.x), this.ty(L.start.y), T, save.hat);
    this.duck.setDepth(10);
    this.duck.setScale(0);
    this.tweens.add({ targets: this.duck, scale: 1, duration: 450, ease: 'Back.easeOut', delay: 150 });
    this.trailHistory.push({ ...L.start });

    this.setupCamera();
    this.scale.on('resize', this.setupCamera, this);

    this.unsub.push(
      bus.on('input:dir', ({ dir, run }) => this.onDir(dir, !!run)),
      bus.on('input:hold', ({ dir }) => {
        if (dir !== this.held) this.holdCooldown = 0;
        this.held = dir;
        if (dir) this.runDir = null;
      }),
      bus.on('game:pause', ({ paused }) => this.setPaused(paused)),
      bus.on('game:hint', () => this.showHint()),
      bus.on('game:quack', () => this.quack()),
      bus.on('layout:insets', (ins) => {
        this.insets = ins;
        this.setupCamera();
      }),
      bus.on('game:overview', ({ on }) => {
        this.overview = on;
        this.setupCamera();
      }),
    );
    this.events.once('shutdown', () => this.cleanup());
    this.events.once('destroy', () => this.cleanup());

    this.scene.get('fx')?.events.emit('theme', this.theme);
    bus.emit('game:ready', { level: L.number });
    this.emitHud();
  }

  private cleanup() {
    this.unsub.forEach((u) => u());
    this.unsub = [];
    this.scale.off('resize', this.setupCamera, this);
  }

  private setupCamera() {
    if (!this.cameras?.main) return;
    const cam = this.cameras.main;
    const vw = this.scale.width;
    const vh = this.scale.height;
    const g = this.level.grid;
    const dpr = (this.registry.get('dpr') as number) || 1;
    const ins = this.insets;
    const plan = planViewport(vw, vh, { top: ins.top * dpr, bottom: ins.bottom * dpr, left: ins.left * dpr, right: ins.right * dpr }, g.width, g.height, dpr);
    cam.setViewport(plan.area.x, plan.area.y, plan.area.w, plan.area.h);
    const fitZoom = Math.min(plan.area.w / this.mazeSize.w, plan.area.h / this.mazeSize.h) * 0.98;
    if (!plan.follow || this.overview) {
      cam.stopFollow();
      cam.removeBounds();
      cam.setZoom(this.overview ? fitZoom : Math.min(fitZoom, plan.tilePx / this.T));
      cam.centerOn(this.mazeSize.w / 2, this.mazeSize.h / 2);
    } else {
      cam.setZoom(plan.tilePx / this.T);
      const m = this.T * 1.5;
      cam.setBounds(-m, -m, this.mazeSize.w + m * 2, this.mazeSize.h + m * 2);
      cam.startFollow(this.duck, true, 0.15, 0.15);
    }
  }

  private setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.tweens.pauseAll();
      this.held = null;
      this.runDir = null;
    } else this.tweens.resumeAll();
  }

  private onDir(dir: Dir, run: boolean) {
    if (this.paused || this.won) return;
    audio.unlock();
    if (this.moving) {
      this.queued = dir;
      this.runDir = run && progress.get().settings.swipeRuns ? dir : null;
      return;
    }
    this.runDir = run && progress.get().settings.swipeRuns ? dir : null;
    this.runSteps = 0;
    if (!this.tryMove(dir)) this.holdCooldown = this.time.now + 450;
  }

  private critterTiles(): Set<number> {
    const w = this.level.grid.width;
    const out = new Set<number>();
    for (const c of this.critters) {
      const cur = c.path[c.idx];
      out.add(cur.y * w + cur.x);
      if (c.moving) {
        const nxt = c.path[c.idx + c.dir];
        if (nxt) out.add(nxt.y * w + nxt.x);
      }
    }
    return out;
  }

  private tryMove(dir: Dir): boolean {
    if (this.moving || this.paused || this.won) return false;
    const s = this.session;
    // Bichinho no caminho? O patinho para e cumprimenta.
    if (this.critters.length) {
      const preview = applyMove(this.level, s.state, dir, { isTimedOpen: (x, y) => s.isTimedOpen(x, y) });
      const occ = this.critterTiles();
      const w = this.level.grid.width;
      if (preview.moved && preview.events.some((e) => e.type === 'step' && occ.has(e.y * w + e.x))) {
        this.duck.face(dir);
        this.duck.bump(dir);
        audio.play('critter');
        this.runDir = null;
        return false;
      }
    }
    const { outcome, events } = s.move(dir);
    this.duck.face(dir);
    if (!outcome.moved) {
      this.onBump(dir, events);
      return false;
    }
    this.moving = true;
    this.duck.startWalk();
    this.animateEvents(dir, events, () => {
      this.moving = false;
      this.duck.stopWalk();
      if (this.won) return;
      this.afterMove(dir, events);
    });
    return true;
  }

  private onBump(dir: Dir, events: SessionEvent[]) {
    this.runDir = null;
    this.duck.bump(dir);
    const bump = events.find((e) => e.type === 'bump') as Extract<SessionEvent, { type: 'bump' }> | undefined;
    vibrate(25, progress.get().settings.vibration);
    if (bump?.reason === 'door' && bump.door !== undefined) {
      audio.play('locked');
      const d = this.doorSprites.get(bump.door);
      if (d) this.tweens.add({ targets: d, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => d.setAngle(0) });
      bus.emit('hud:toast', { text: `Precisa da chave ${KEY_NAMES[this.level.doors[bump.door].color]}!`, icon: '🗝️' });
    } else if (bump?.reason === 'timed') {
      audio.play('bump');
      bus.emit('hud:toast', { text: 'Espere um pouquinho...', icon: '⏳' });
    } else audio.play('bump');
  }

  private animateEvents(dir: Dir, events: SessionEvent[], done: () => void) {
    // Agrupa eventos por passo para tocar efeitos no tile certo.
    type Seg = { x: number; y: number; slide: boolean; extras: SessionEvent[]; pre: SessionEvent[] };
    const segs: Seg[] = [];
    let pre: SessionEvent[] = [];
    for (const e of events) {
      if (e.type === 'step') {
        segs.push({ x: e.x, y: e.y, slide: e.slide, extras: [], pre });
        pre = [];
      } else if (e.type === 'door') pre.push(e);
      else if (segs.length) segs[segs.length - 1].extras.push(e);
    }
    const run = (i: number) => {
      if (i >= segs.length) return done();
      const seg = segs[i];
      seg.pre.forEach((e) => this.handleEvent(e));
      if (seg.slide && i === 1) audio.play('slide');
      if (!seg.slide && i === 0) audio.play('step');
      this.tweens.add({
        targets: this.duck,
        x: this.tx(seg.x),
        y: this.ty(seg.y),
        duration: seg.slide ? SLIDE_MS : STEP_MS,
        ease: seg.slide ? 'Linear' : 'Sine.easeInOut',
        onComplete: () => {
          this.trailHistory.push({ x: seg.x, y: seg.y });
          this.dropFootprint(seg.x, seg.y, dir);
          let waitTeleport = false;
          for (const e of seg.extras) {
            if (e.type === 'teleport') {
              waitTeleport = true;
              audio.play('teleport');
              this.duck.teleport(this.tx(e.to.x), this.ty(e.to.y), () => {
                this.trailHistory.push({ ...e.to });
                run(i + 1);
              });
            } else this.handleEvent(e);
          }
          if (this.won) return;
          if (!waitTeleport) run(i + 1);
        },
      });
    };
    run(0);
  }

  private handleEvent(e: SessionEvent) {
    const T = this.T;
    switch (e.type) {
      case 'coin': {
        const s = this.coinSprites.get(e.index);
        if (s) {
          this.tweens.killTweensOf(s);
          this.tweens.add({ targets: s, y: s.y - T * 0.9, alpha: 0, scale: s.scale * 1.4, duration: 380, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
        }
        this.sparkle(this.tx(e.x), this.ty(e.y), 0xffd43b, 8);
        audio.play('coin');
        vibrate(10, progress.get().settings.vibration);
        this.emitHud();
        break;
      }
      case 'key':
      case 'goldKey': {
        const s = e.type === 'key' ? this.keySprites.get(e.index) : this.goldKeySprite;
        if (s) {
          this.tweens.killTweensOf(s);
          this.tweens.add({ targets: s, y: s.y - T, scale: s.scale * 1.6, alpha: 0, angle: 360, duration: 600, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
        }
        this.sparkle(this.tx(e.x), this.ty(e.y), 0xffffff, 14);
        audio.play('key');
        bus.emit('hud:toast', { text: e.type === 'key' ? `Chave ${KEY_NAMES[this.level.keys[e.index].color]}!` : 'Chave dourada! Abre os baús!', icon: e.type === 'key' ? '🗝️' : '✨' });
        this.emitHud();
        break;
      }
      case 'door': {
        const d = this.doorSprites.get(e.index);
        if (d) {
          this.doorSprites.delete(e.index);
          this.tweens.add({ targets: d, scaleY: 0, alpha: 0, y: d.y - T * 0.3, duration: 260, ease: 'Back.easeIn', onComplete: () => d.destroy() });
        }
        this.sparkle(this.tx(e.x), this.ty(e.y), 0xfff3bf, 10);
        audio.play('door');
        break;
      }
      case 'chest': {
        const c = this.chestSprites.get(e.index);
        c?.setTexture('chest-open');
        if (c) this.tweens.add({ targets: c, scale: c.scale * 1.2, duration: 150, yoyo: true });
        for (let i = 0; i < 5; i++) {
          const coin = this.add.image(this.tx(e.x), this.ty(e.y), 'coin').setDisplaySize(T * 0.4, T * 0.4).setDepth(20);
          this.tweens.add({ targets: coin, x: coin.x + (i - 2) * T * 0.3, y: coin.y - T * (0.8 + Math.random() * 0.5), alpha: 0, duration: 700, delay: i * 60, ease: 'Quad.easeOut', onComplete: () => coin.destroy() });
        }
        audio.play('chest');
        bus.emit('hud:toast', { text: `Tesouro! +${e.coins} moedas`, icon: '💰' });
        this.emitHud();
        break;
      }
      case 'chestLocked':
        if (!this.lockedToastShown) {
          this.lockedToastShown = true;
          bus.emit('hud:toast', { text: 'Ache a chave dourada para abrir!', icon: '🔒' });
        }
        break;
      case 'win':
        this.onWin();
        break;
    }
  }
  private lockedToastShown = false;
  private holdCooldown = 0;

  private afterMove(dir: Dir, events: SessionEvent[]) {
    const collected = events.some((e) => e.type === 'coin' || e.type === 'key' || e.type === 'goldKey' || e.type === 'teleport' || e.type === 'chest');
    // Corrida por deslizar: segue o corredor até um cruzamento.
    if (this.runDir && !collected && this.runSteps < 80) {
      const next = this.nextRunDir(dir);
      if (next) {
        this.runSteps++;
        this.runDir = next;
        if (this.tryMove(next)) return;
      }
    }
    this.runDir = null;
    if (this.queued) {
      const q = this.queued;
      this.queued = null;
      this.tryMove(q);
      return;
    }
    if (this.held && !this.tryMove(this.held)) this.holdCooldown = this.time.now + 450;
  }

  private nextRunDir(cameFrom: Dir): Dir | null {
    const { x, y } = this.session.state;
    const g = this.level.grid;
    if (g.get(x, y) === Tile.Ice) return null;
    const open = DIRS.filter((d) => g.isWalkable(x + DELTA[d].x, y + DELTA[d].y) && d !== OPPOSITE[cameFrom]);
    if (open.length !== 1) return null; // cruzamento ou beco: para e deixa a criança escolher
    const n = { x: x + DELTA[open[0]].x, y: y + DELTA[open[0]].y };
    if (g.get(n.x, n.y) === Tile.Door) return null;
    if (this.level.timed.some((t) => t.x === n.x && t.y === n.y)) return null;
    return open[0];
  }

  private onWin() {
    if (this.won) return;
    this.won = true;
    this.held = null;
    this.runDir = null;
    const s = this.session;
    const stars = computeStars(this.level, { collectedAll: s.collectedAll, elapsedMs: s.elapsedMs });
    audio.play('win');
    vibrate([30, 60, 30], progress.get().settings.vibration);
    this.duck.celebrate(4);
    this.cameras.main.stopFollow();
    this.tweens.add({ targets: this.cameras.main, zoom: this.cameras.main.zoom * 1.15, duration: 900, ease: 'Sine.easeInOut' });
    this.cameras.main.pan(this.duck.x, this.duck.y, 900, 'Sine.easeInOut');
    this.scene.get('fx')?.events.emit('confetti');
    this.sparkle(this.duck.x, this.duck.y, 0xffd43b, 24);
    this.time.delayedCall(1300, () =>
      bus.emit('game:won', {
        level: this.level.number,
        stars,
        timeMs: s.elapsedMs,
        coins: s.coinsCollected,
        allCoins: s.collectedAll,
        hints: s.hintsUsed,
        parTime: this.level.parTime,
      }),
    );
  }

  private dropFootprint(x: number, y: number, dir: Dir) {
    if (!progress.get().settings.footprints) return;
    const f = this.add.image(this.tx(x), this.ty(y) + this.T * 0.15, 'footprint').setDisplaySize(this.T * 0.32, this.T * 0.32);
    f.setAngle({ up: 0, right: 90, down: 180, left: 270 }[dir]);
    this.footLayer.add(f);
    this.tweens.add({ targets: f, alpha: 0, delay: 4000, duration: 2500, onComplete: () => f.destroy() });
  }

  private sparkle(x: number, y: number, tint: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = this.T * (0.5 + Math.random() * 0.4);
      const sp = this.add.image(x, y, 'sparkle').setDisplaySize(this.T * 0.28, this.T * 0.28).setTint(tint).setDepth(30);
      this.tweens.add({ targets: sp, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, alpha: 0, scale: 0, duration: 500 + Math.random() * 200, ease: 'Quad.easeOut', onComplete: () => sp.destroy() });
    }
  }

  private showHint() {
    if (this.won || this.paused) return;
    this.hintLayer.removeAll(true);
    const path = this.session.hint(7);
    audio.play('hint');
    path.forEach((p, i) => {
      const s = this.add.image(this.tx(p.x), this.ty(p.y), 'sparkle').setDisplaySize(this.T * 0.45, this.T * 0.45).setTint(0xfff176).setAlpha(0);
      const halo = this.add.image(this.tx(p.x), this.ty(p.y), 'glow').setDisplaySize(this.T * 0.7, this.T * 0.7).setTint(0xffe066).setAlpha(0);
      this.hintLayer.add([halo, s]);
      this.tweens.add({ targets: [s, halo], alpha: { from: 0, to: 0.95 }, delay: i * 110, duration: 220 });
      this.tweens.add({ targets: s, angle: 180, duration: 1600, repeat: -1 });
      this.tweens.add({ targets: [s, halo], alpha: 0, delay: 3200 + i * 110, duration: 600, onComplete: () => { s.destroy(); halo.destroy(); } });
    });
    this.emitHud();
  }

  private quack() {
    if (this.won) return;
    audio.unlock();
    audio.play('quack');
    this.duck.quack();
    const heart = this.add.text(this.duck.x + this.T * 0.3, this.duck.y - this.T * 0.9, 'Quack!', {
      fontFamily: 'Fredoka, sans-serif',
      fontSize: `${Math.round(this.T * 0.34)}px`,
      color: '#ffffff',
      stroke: '#3B2F2F',
      strokeThickness: Math.max(3, this.T * 0.08),
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: heart, y: heart.y - this.T * 0.6, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => heart.destroy() });
    // Bichinhos por perto dão um pulinho.
    for (const c of this.critters) {
      if (Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, this.duck.x, this.duck.y) < this.T * 4)
        this.tweens.add({ targets: c.sprite, y: c.sprite.y - this.T * 0.3, duration: 150, yoyo: true });
    }
  }

  private emitHud() {
    const s = this.session;
    bus.emit('hud:update', {
      level: this.level.number,
      coins: s.coinsTaken.size + s.chestsOpened.size,
      coinsTotal: s.totalCollectibles,
      keys: [...s.keysTaken].map((i) => this.level.keys[i].color),
      goldKey: s.goldKeyTaken,
      timeMs: s.elapsedMs,
    });
  }

  update(_time: number, delta: number) {
    if (this.paused) return;
    const dt = Math.min(delta, 100);
    if (!this.won) this.session.tick(dt);
    this.duck?.update(dt);

    // Obstáculos temporizados.
    for (const t of this.timedSprites) {
      const open = this.session.isTimedOpen(t.x, t.y);
      if (open !== t.open) {
        t.open = open;
        t.s.setTexture(`timed-${this.theme.timedKind}-${open ? 'down' : 'up'}`);
        const sc = t.s.scaleX;
        this.tweens.add({ targets: t.s, scaleY: { from: sc * 0.6, to: sc }, duration: 220, ease: 'Back.easeOut' });
        if (Phaser.Math.Distance.Between(t.s.x, t.s.y, this.duck.x, this.duck.y) < this.T * 3) audio.play('pop');
      }
    }

    // Bichinhos.
    const w = this.level.grid.width;
    for (const c of this.critters) {
      c.frameT += dt;
      if (c.frameT > 220) {
        c.frameT = 0;
        c.frame = c.frame ? 0 : 1;
        c.sprite.setTexture(`critter-${this.theme.critter}-${c.frame}`);
      }
      if (!c.moving) {
        let next = c.idx + c.dir;
        if (next < 0 || next >= c.path.length) {
          c.dir = (c.dir * -1) as 1 | -1;
          next = c.idx + c.dir;
        }
        const np = c.path[next];
        const duckTile = this.session.state.y * w + this.session.state.x;
        const duckVisual = Math.round((this.duck.y - this.pad - this.T / 2) / this.T) * w + Math.round((this.duck.x - this.pad - this.T / 2) / this.T);
        if (np.y * w + np.x === duckTile || np.y * w + np.x === duckVisual) {
          // Educado: dá meia-volta em vez de esbarrar no patinho.
          c.dir = (c.dir * -1) as 1 | -1;
          continue;
        }
        c.moving = true;
        c.t = 0;
        c.sprite.setFlipX(np.x < c.path[c.idx].x);
      } else {
        c.t += dt / c.stepMs;
        const a = c.path[c.idx];
        const b = c.path[c.idx + c.dir];
        const k = Math.min(1, c.t);
        c.sprite.setPosition(this.tx(a.x) + (this.tx(b.x) - this.tx(a.x)) * k, this.ty(a.y) + (this.ty(b.y) - this.ty(a.y)) * k);
        if (k >= 1) {
          c.idx += c.dir;
          c.moving = false;
        }
      }
    }

    // Segurar a direção: continua andando (sem "martelar" a parede).
    if (!this.moving && !this.won && this.held && this.time.now >= this.holdCooldown) {
      if (!this.tryMove(this.held)) this.holdCooldown = this.time.now + 450;
    }

    this.hudTimer += dt;
    if (this.hudTimer > 250) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }
}
