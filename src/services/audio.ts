import { SFX, type SfxName, type Synth } from '../assets/sounds/sfx';
import { buildPattern, type MusicStyle, type Pattern } from '../assets/sounds/music';

interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  musicOn: boolean;
  sfxOn: boolean;
}

const N = (semi: number) => 440 * Math.pow(2, (semi - 69) / 12);

/** Motor de áudio do jogo (Web Audio). */
class AudioService {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private settings: AudioSettings = { masterVolume: 0.8, musicVolume: 0.45, sfxVolume: 0.9, musicOn: true, sfxOn: true };
  private musicTimer: number | null = null;
  private pattern: Pattern | null = null;
  private style: MusicStyle | null = null;
  private step = 0;
  private nextTime = 0;
  private suspendedByPage = false;
  private noiseBuf: AudioBuffer | null = null;

  /** Deve ser chamado num gesto do usuário (toque/clique) — exigência do iOS. */
  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      this.musicBus.connect(this.master);
      this.sfxBus.connect(this.master);
      this.master.connect(comp).connect(this.ctx.destination);
      this.applyVolumes();
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.suspendedByPage = true;
          void this.ctx.suspend();
        } else if (this.suspendedByPage) {
          this.suspendedByPage = false;
          void this.ctx.resume();
        }
      });
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  configure(s: AudioSettings) {
    this.settings = { ...s };
    this.applyVolumes();
    if (!s.musicOn) this.stopMusic();
    else if (this.style && !this.musicTimer) this.startMusic(this.style);
  }

  private applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.settings.masterVolume, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.settings.musicOn ? this.settings.musicVolume * 0.5 : 0, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.settings.sfxOn ? this.settings.sfxVolume : 0, t, 0.05);
  }

  private synth(out: AudioNode): Synth {
    const ctx = this.ctx!;
    return {
      ctx,
      out,
      tone: (freq, t, dur, o = {}) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = o.type ?? 'sine';
        osc.frequency.setValueAtTime(freq, t);
        if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * o.slide), t + dur);
        const vol = o.vol ?? 0.2;
        const a = o.attack ?? 0.01;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + a);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        let node: AudioNode = osc;
        if (o.filter) {
          const f = ctx.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.value = o.filter;
          node.connect(f);
          node = f;
        }
        node.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      },
      noise: (t, dur, o = {}) => {
        if (!this.noiseBuf) {
          this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = this.noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = o.type ?? 'lowpass';
        f.frequency.value = o.filter ?? 2000;
        const g = ctx.createGain();
        g.gain.setValueAtTime(o.vol ?? 0.1, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f).connect(g).connect(out);
        src.start(t);
        src.stop(t + dur + 0.05);
      },
    };
  }

  play(name: SfxName) {
    if (!this.ctx || !this.settings.sfxOn || this.ctx.state !== 'running') return;
    SFX[name](this.synth(this.sfxBus), this.ctx.currentTime + 0.01);
  }

  startMusic(style: MusicStyle, seed = 7) {
    this.style = style;
    this.pattern = buildPattern(style, seed);
    if (!this.ctx || !this.settings.musicOn) return;
    this.stopMusic();
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => this.schedule(), 60);
  }

  stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }

  private schedule() {
    if (!this.ctx || !this.pattern || !this.style) return;
    const stepDur = 60 / this.style.bpm / 2;
    const s = this.synth(this.musicBus);
    while (this.nextTime < this.ctx.currentTime + 0.25) {
      const p = this.pattern;
      const i = this.step % p.melody.length;
      const note = p.melody[i];
      if (note !== null) s.tone(N(note), this.nextTime, stepDur * 1.6, { type: this.style.wave, vol: this.style.wave === 'square' ? 0.05 : 0.12, filter: 2400 });
      if (i % p.stepsPerBar === 0) {
        const b = p.bass[Math.floor(i / p.stepsPerBar) % p.bass.length];
        s.tone(N(b), this.nextTime, stepDur * 7, { type: 'sine', vol: 0.16 });
        s.tone(N(b + 12), this.nextTime + stepDur * 4, stepDur * 3, { type: 'triangle', vol: 0.06 });
      }
      if (i % 2 === 1) s.noise(this.nextTime, 0.04, { vol: 0.015, filter: 7000, type: 'highpass' });
      this.nextTime += stepDur;
      this.step++;
    }
  }
}

export const audio = new AudioService();

export function vibrate(ms: number | number[], enabled: boolean) {
  if (!enabled) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sem suporte */
  }
}
