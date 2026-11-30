import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import './styles/main.css';
import { createGame } from './game/config';
import { App } from './components/App';
import { Backdrop } from './components/Backdrop';
import { applySettings } from './components/Settings';
import { progress } from './services/state';
import { audio } from './services/audio';
import { registerPwa } from './services/pwa';
import { buildLevel } from './game/levels/buildLevel';
import { solve } from './game/systems/solver';

const appEl = document.getElementById('app')!;
const backdrop = new Backdrop();
appEl.append(backdrop.el);
const gameRoot = document.createElement('div');
gameRoot.id = 'game-root';
appEl.append(gameRoot);
const ui = document.createElement('div');
ui.className = 'layer';
appEl.append(ui);

applySettings(progress.get().settings);
const game = createGame(gameRoot);
const app = new App(ui, game, backdrop);

// Áudio só pode começar após um toque (regra dos navegadores móveis).
const unlock = () => {
  audio.unlock();
  window.removeEventListener('pointerdown', unlock);
  window.removeEventListener('keydown', unlock);
};
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

// Abre direto numa fase pelo endereço (#fase-12) — útil para testes.
const m = /^#fase-(\d+)$/.exec(location.hash);
const lvl = m ? Number(m[1]) : 0;
if (lvl && progress.isUnlocked(lvl)) app.play(lvl);
else app.go('home');

const hideLoading = () => {
  const l = document.getElementById('loading');
  if (!l) return;
  l.style.opacity = '0';
  setTimeout(() => l.remove(), 450);
};
if (game.registry.get('assets-ready')) hideLoading();
else game.events.once('assets-ready', hideLoading);
setTimeout(hideLoading, 4000);

registerPwa();

// Evita zoom por gesto de pinça/duplo toque no iOS.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// Exposto para testes automatizados de interface.
(window as unknown as { __patinho: unknown }).__patinho = { app, game, progress, solution: (n: number) => solve(buildLevel(n))?.dirs ?? [] };
