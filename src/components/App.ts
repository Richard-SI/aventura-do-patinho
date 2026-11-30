import type Phaser from 'phaser';
import { Backdrop } from './Backdrop';
import { Home } from './Home';
import { LevelSelect } from './LevelSelect';
import { Settings } from './Settings';
import { Wardrobe } from './Wardrobe';
import { Medals } from './Medals';
import { Help } from './Help';
import { GameScreen } from './GameScreen';
import { Ending } from './Ending';
import { audio } from '../services/audio';
import { themeFor } from '../assets/worlds/themes';
import type { Router, ScreenName } from './router';

/** Controla qual tela está visível (menus em DOM por cima do canvas do Phaser). */
export class App implements Router {
  private current: { el: HTMLElement; destroy?: () => void } | null = null;
  private history: ScreenName[] = [];
  private name: ScreenName = 'home';

  constructor(
    private root: HTMLElement,
    private game: Phaser.Game,
    private backdrop: Backdrop,
  ) {}

  go(screen: ScreenName, params: Record<string, unknown> = {}) {
    this.current?.destroy?.();
    this.current?.el.remove();
    if (screen !== this.name) this.history.push(this.name);
    this.name = screen;
    const r = this as Router;
    let next: { el: HTMLElement; destroy?: () => void };
    switch (screen) {
      case 'select':
        next = { el: LevelSelect(r, this.backdrop, params.world as number | undefined) };
        break;
      case 'settings':
        next = { el: Settings(r) };
        break;
      case 'wardrobe':
        next = { el: Wardrobe(r) };
        break;
      case 'medals':
        next = { el: Medals(r) };
        break;
      case 'help':
        next = { el: Help(r) };
        break;
      case 'game':
        next = GameScreen(r, this.game, this.backdrop, (params.level as number) ?? 1);
        break;
      case 'ending':
        next = Ending(r, this.game, this.backdrop);
        break;
      default:
        this.backdrop.setWorld(1);
        next = { el: Home(r) };
    }
    if (screen !== 'game' && screen !== 'select') this.backdrop.setWorld(screen === 'ending' ? 10 : 1);
    if (screen !== 'game') audio.startMusic(themeFor(1).music, 3);
    this.current = next;
    this.root.append(next.el);
    location.hash = screen === 'game' ? `fase-${params.level}` : screen === 'home' ? '' : screen;
  }

  play(level: number) {
    audio.unlock();
    this.go('game', { level: Math.max(1, Math.min(100, level)) });
  }

  back() {
    this.go(this.history.pop() ?? 'home');
  }
}
