import type Phaser from 'phaser';
import { h, button, img, icon, formatTime, toggle } from './ui';
import { DPad, Joystick } from './Controls';
import { helpSteps } from './Help';
import { bus, type HudState, type WinInfo, type Insets } from '../game/EventBus';
import { WORLDS } from '../game/levels/worlds';
import { buildLevel } from '../game/levels/buildLevel';
import { themeFor } from '../assets/worlds/themes';
import { coinSvg, keySvg, starSvg } from '../assets/ui/items';
import { duckSvg, hatSvg } from '../assets/characters/duck';
import { skinById } from '../services/shop';
import { progress } from '../services/state';
import { audio } from '../services/audio';
import { awardMedals } from '../services/achievements';
import { useKeyboard } from '../hooks/useKeyboard';
import { useSwipe } from '../hooks/useSwipe';
import { applySettings } from './Settings';
import type { Router } from './router';
import type { Backdrop } from './Backdrop';

/**
 * Tela de jogo: HUD em cima, labirinto no centro (Phaser), controles embaixo
 * (ou nas laterais, com o celular deitado).
 */
export function GameScreen(router: Router, game: Phaser.Game, backdrop: Backdrop, levelNumber: number): { el: HTMLElement; destroy: () => void } {
  let level = levelNumber;
  const offs: (() => void)[] = [];
  let paused = false;
  let modal: HTMLElement | null = null;
  let overview = false;

  const root = h('div', { class: 'layer game-ui' });

  // ---------- HUD ----------
  const levelTitle = h('b', {});
  const levelSub = h('span', {});
  const coinsTxt = h('span', {}, '0/0');
  const keysBox = h('div', { class: 'keys' });
  const timer = h('div', { class: 'pill counter timer' }, '⏱', h('span', {}, '0:00'));
  const hud = h(
    'div',
    { class: 'hud' },
    button('', { color: 'yellow', size: 'round small', icon: 'pause', label: 'Pausar', onClick: () => openPause() }),
    h('div', { class: 'level-pill' }, levelTitle, levelSub),
    h('div', { class: 'pill counter' }, img(coinSvg(), 'ico'), coinsTxt, keysBox),
    timer,
    button('', { color: 'blue', size: 'round small', icon: 'restart', label: 'Reiniciar fase', onClick: () => restart() }),
    button('', { color: 'yellow', size: 'round small', icon: 'hint', label: 'Dica', onClick: () => hint() }),
  );

  // ---------- Controles ----------
  const controlsWrap = h('div', { class: 'controls' });
  let pad: { el: HTMLElement; destroy: () => void } | null = null;
  const quack = button('QUACK!', { color: 'green', icon: 'megaphone', label: 'Grasnar', onClick: () => bus.emit('game:quack') });
  quack.classList.add('quack-btn');
  const mapBtn = button('', { color: 'white', size: 'round small', icon: 'map', label: 'Ver o mapa todo', onClick: () => toggleOverview() });
  const helpBtn = button('', { color: 'white', size: 'round small', icon: 'help', label: 'Ajuda', onClick: () => openHelp() });
  const noRush = h('div', { class: 'pill no-rush' }, icon('smile'), 'Sem pressa');
  const side = h('div', { class: 'side-actions' }, h('div', { style: { display: 'flex', gap: '10px' } }, mapBtn, helpBtn), quack, noRush);

  const buildPad = () => {
    pad?.destroy();
    pad = progress.get().settings.controlScheme === 'joystick' ? Joystick() : DPad();
    controlsWrap.replaceChildren(pad.el, side);
  };
  buildPad();
  root.append(hud, controlsWrap);

  // ---------- Layout (insets para o Phaser) ----------
  const measure = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const landscape = vw > vh * 1.15;
    root.classList.toggle('landscape', landscape);
    const hb = hud.getBoundingClientRect();
    const pb = pad!.el.getBoundingClientRect();
    const sb = side.getBoundingClientRect();
    let ins: Insets;
    if (landscape) ins = { top: hb.bottom + 4, bottom: 8, left: pb.right + 8, right: vw - sb.left + 8 };
    else ins = { top: hb.bottom + 6, bottom: vh - Math.min(pb.top, sb.top) + 8, left: 6, right: 6 };
    bus.emit('layout:insets', ins);
    return ins;
  };
  const ro = new ResizeObserver(() => measure());
  ro.observe(root);
  offs.push(() => ro.disconnect());

  // ---------- Atualizações do HUD ----------
  const goldKey = keySvg('gold');
  const keyImgs: Record<string, string> = { red: keySvg('red'), blue: keySvg('blue'), green: keySvg('green'), purple: keySvg('purple') };
  let lastKeys = '';
  offs.push(
    bus.on('hud:update', (s: HudState) => {
      coinsTxt.textContent = `${s.coins}/${s.coinsTotal}`;
      (timer.lastChild as HTMLElement).textContent = formatTime(s.timeMs);
      const k = s.keys.join(',') + (s.goldKey ? ',gold' : '');
      if (k !== lastKeys) {
        lastKeys = k;
        keysBox.replaceChildren(...s.keys.map((c) => img(keyImgs[c])), ...(s.goldKey ? [img(goldKey)] : []));
      }
    }),
    bus.on('hud:toast', ({ text, icon: ic }) => toast(text, ic)),
    bus.on('game:won', (w) => onWin(w)),
  );

  const toast = (text: string, ic?: string) => {
    root.querySelector('.toast')?.remove();
    const t = h('div', { class: 'toast', role: 'status' }, ic ?? '', text);
    root.append(t);
    setTimeout(() => t.remove(), 2300);
  };

  // ---------- Teclado e deslizar ----------
  offs.push(
    useKeyboard({
      dir: (d) => !paused && bus.emit('input:dir', { dir: d }),
      hold: (d) => bus.emit('input:hold', { dir: paused ? null : d }),
      action: (a) => {
        if (a === 'pause') return paused ? closeModal() : openPause();
        if (paused) return;
        if (a === 'hint') hint();
        else if (a === 'restart') restart();
        else if (a === 'quack') bus.emit('game:quack');
        else if (a === 'map') toggleOverview();
      },
    }),
    useSwipe(document.getElementById('app')!, (dir) => !paused && bus.emit('input:dir', { dir, run: true })),
  );

  // ---------- Ações ----------
  function start(n: number) {
    level = n;
    closeModal(true);
    overview = false;
    const L = buildLevel(n);
    const w = WORLDS[L.world - 1];
    levelTitle.textContent = `Fase ${n}`;
    levelSub.textContent = `${w.emoji} Mundo ${L.world} · ${w.name}`;
    timer.style.display = progress.get().settings.showTimer ? '' : 'none';
    backdrop.setWorld(L.world);
    progress.markPlayed(n);
    const ins = measure();
    if (game.scene.isActive('game')) game.scene.stop('game');
    game.scene.start('game', { level: n, insets: ins });
    audio.startMusic(themeFor(L.world).music, L.world * 31);
    root.querySelector('.tip-bubble')?.remove();
    if (L.tip) showTip(L.tip);
  }

  function showTip(text: string) {
    const d = progress.get();
    const close = button('', { color: 'red', size: 'round small', icon: 'close', label: 'Fechar dica', onClick: () => bubble.remove() });
    close.classList.add('close');
    const bubble = h('div', { class: 'tip-bubble', role: 'note' }, img(duckSvg(skinById(d.skin), 'happy')), text, close);
    root.append(bubble);
    setTimeout(() => bubble.remove(), 7000);
    // Some assim que a criança começa a andar.
    const off = bus.on('input:dir', () => {
      setTimeout(() => bubble.remove(), 1200);
      off();
    });
    offs.push(off);
  }

  function restart() {
    if (modal) closeModal(true);
    audio.play('pop');
    start(level);
  }

  function hint() {
    progress.update((d) => d.hintsUsed++);
    bus.emit('game:hint');
  }

  function toggleOverview() {
    overview = !overview;
    mapBtn.classList.toggle('pressed', overview);
    bus.emit('game:overview', { on: overview });
  }

  function setPaused(p: boolean) {
    paused = p;
    bus.emit('input:hold', { dir: null });
    bus.emit('game:pause', { paused: p });
  }

  function openModal(content: HTMLElement, pause = true) {
    closeModal(true);
    if (pause) setPaused(true);
    modal = h('div', { class: 'modal-back' }, content);
    root.append(modal);
  }

  function closeModal(silent = false) {
    if (!modal) return;
    modal.remove();
    modal = null;
    if (paused) setPaused(false);
    if (!silent) audio.play('click');
  }

  function openPause() {
    if (modal) return;
    const s = progress.get().settings;
    const set = (k: 'musicOn' | 'sfxOn', v: boolean) => {
      progress.update((d) => (d.settings[k] = v));
      applySettings(progress.get().settings);
    };
    openModal(
      h(
        'div',
        { class: 'modal' },
        h('div', { class: 'ribbon blue' }, 'Pausa'),
        h('p', {}, 'O patinho está esperando você! 💛'),
        h('div', { class: 'setting' }, h('label', {}, '🎵 Música'), toggle(s.musicOn, (v) => set('musicOn', v), 'Música')),
        h('div', { class: 'setting' }, h('label', {}, '🔊 Sons'), toggle(s.sfxOn, (v) => set('sfxOn', v), 'Sons')),
        h(
          'div',
          { class: 'actions' },
          button('CONTINUAR', { size: 'big', icon: 'play', onClick: () => closeModal() }),
          button('REINICIAR', { color: 'blue', icon: 'restart', onClick: () => restart() }),
          h(
            'div',
            { class: 'row' },
            button('Fases', { color: 'yellow', icon: 'map', onClick: () => leave('select') }),
            button('Início', { color: 'white', icon: 'home', onClick: () => leave('home') }),
          ),
        ),
      ),
    );
  }

  function openHelp() {
    openModal(
      h(
        'div',
        { class: 'modal', style: { maxWidth: '520px' } },
        h('div', { class: 'ribbon green' }, 'Como jogar'),
        helpSteps(),
        h('div', { class: 'actions' }, button('ENTENDI!', { size: 'big', onClick: () => closeModal() })),
      ),
    );
  }

  function onWin(w: WinInfo) {
    const L = buildLevel(w.level);
    const result = progress.completeLevel(w.level, w.stars, w.timeMs, w.coins, w.allCoins);
    let medals: ReturnType<typeof awardMedals> = [];
    progress.update((d) => (medals = awardMedals(d, { lastLevel: w.level, lastStars: w.stars, lastHints: w.hints, lastTimeMs: w.timeMs, lastPar: w.parTime })));

    if (w.level === 100) {
      audio.play('fanfare');
      setTimeout(() => leave('ending'), 600);
      return;
    }

    const d = progress.get();
    const stars = h('div', { class: 'win-stars' }, ...[1, 2, 3].map((i) => img(starSvg(i <= w.stars))));
    const duck = h('div', { class: 'win-duck', style: { position: 'relative' } }, img(duckSvg(skinById(d.skin), 'happy'), '', 'Patinho comemorando'));
    const hat = hatSvg(d.hat);
    if (hat) duck.append(Object.assign(img(hat), { style: 'position:absolute;inset:0;width:100%;height:100%' }));
    duck.querySelectorAll('img').forEach((i) => Object.assign(i.style, { width: '100%', height: '100%' }));

    const reasons = [
      '⭐ Chegou ao ninho!',
      w.allCoins ? '⭐ Pegou todas as moedas!' : `☆ Pegue todas as ${L.coins.length + L.chests.length > 1 ? 'moedas' : 'moedas'} para mais uma estrela`,
      w.timeMs / 1000 <= L.parTime ? '⭐ Foi bem rapidinho!' : `☆ Termine em até ${formatTime(L.parTime * 1000)} para mais uma`,
    ];
    const nextWorld = result.unlockedWorld ? WORLDS[result.unlockedWorld - 1] : null;
    openModal(
      h(
        'div',
        { class: 'modal' },
        h('div', { class: 'ribbon' }, 'Fase Concluída!'),
        stars,
        duck,
        h('div', { class: 'win-stats' }, h('div', { class: 'pill' }, '⏱ ', formatTime(w.timeMs)), h('div', { class: 'pill' }, img(coinSvg(), 'ico'), `+${w.coins}`)),
        h('div', { style: { fontSize: '15px', margin: '10px 0 0', lineHeight: '1.5' } }, ...reasons.map((r) => h('div', {}, r))),
        nextWorld ? h('div', { class: 'unlock-banner' }, `🎉 Novo mundo: ${nextWorld.emoji} ${nextWorld.name}!`) : null,
        ...medals.map((m) => h('div', { class: 'unlock-banner' }, `🏅 Nova medalha: ${m.emoji} ${m.name}`)),
        h(
          'div',
          { class: 'actions' },
          button('PRÓXIMA FASE', { size: 'big', icon: 'next', onClick: () => start(w.level + 1) }),
          h(
            'div',
            { class: 'row' },
            button('DE NOVO', { color: 'blue', icon: 'restart', label: 'Jogar novamente', onClick: () => start(w.level) }),
            button('', { color: 'white', size: 'round', icon: 'home', label: 'Início', onClick: () => leave('home') }),
          ),
        ),
      ),
    );
    stars.querySelectorAll('img').forEach((s, i) => {
      if (i >= w.stars) {
        setTimeout(() => s.classList.add('show'), 300 + i * 350);
        return;
      }
      setTimeout(() => {
        s.classList.add('show');
        audio.play('star');
      }, 300 + i * 350);
    });
    if (nextWorld) setTimeout(() => audio.play('unlock'), 1500);
  }

  function leave(to: 'home' | 'select' | 'ending') {
    closeModal(true);
    game.scene.stop('game');
    router.go(to, to === 'select' ? { world: Math.ceil(level / 10) } : undefined);
  }

  // Começa assim que as texturas estiverem prontas.
  const boot = () => requestAnimationFrame(() => start(levelNumber));
  if (game.registry.get('assets-ready')) boot();
  else game.events.once('assets-ready', boot);

  return {
    el: root,
    destroy() {
      offs.forEach((o) => o());
      pad?.destroy();
      audio.stopMusic();
      if (game.scene.isActive('game')) game.scene.stop('game');
      (game.scene.getScene('fx') as Phaser.Scene | null)?.events.emit('theme', null);
      bus.emit('input:hold', { dir: null });
    },
  };
}
