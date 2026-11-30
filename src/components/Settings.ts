import { h, button, toggle } from './ui';
import { progress } from '../services/state';
import { audio } from '../services/audio';
import type { Settings as S } from '../storage/progress';
import type { Router } from './router';

export function applySettings(s: S) {
  audio.configure(s);
  document.documentElement.dataset.pad = s.controlSize;
}

/** Configurações: volume, música, efeitos, tamanho e tipo de controle, acessibilidade. */
export function Settings(router: Router, onBack?: () => void): HTMLElement {
  const s = progress.get().settings;
  const set = <K extends keyof S>(k: K, v: S[K]) => {
    progress.update((d) => (d.settings[k] = v));
    applySettings(progress.get().settings);
  };
  const slider = (k: 'masterVolume' | 'musicVolume' | 'sfxVolume', label: string) => {
    const r = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(s[k]), 'aria-label': label });
    r.addEventListener('input', () => set(k, Number(r.value)));
    r.addEventListener('change', () => audio.play('coin'));
    return h('div', { class: 'setting' }, h('label', {}, label), r);
  };
  const seg = <T extends string>(value: T, options: [T, string][], onPick: (v: T) => void) => {
    const wrap = h('div', { class: 'seg', role: 'radiogroup' });
    for (const [v, label] of options) {
      const b = h('button', { type: 'button', class: v === value ? 'on' : '', role: 'radio', 'aria-checked': String(v === value) }, label);
      b.addEventListener('click', () => {
        wrap.querySelectorAll('button').forEach((x) => {
          x.classList.remove('on');
          x.setAttribute('aria-checked', 'false');
        });
        b.classList.add('on');
        b.setAttribute('aria-checked', 'true');
        audio.play('click');
        onPick(v);
      });
      wrap.append(b);
    }
    return wrap;
  };
  const row = (label: string, ctrl: HTMLElement) => h('div', { class: 'setting' }, h('label', {}, label), ctrl);

  const back = onBack ?? (() => router.go('home'));
  return h(
    'div',
    { class: 'screen' },
    h('div', { class: 'screen-title' }, button('', { color: 'white', size: 'round', icon: 'back', label: 'Voltar', onClick: back }), h('h2', {}, 'Configurações'), h('div', { style: { width: '60px' } })),
    h(
      'div',
      { class: 'panel' },
      h('h3', {}, '🔊 Sons'),
      slider('masterVolume', 'Volume geral'),
      row('Música', toggle(s.musicOn, (v) => set('musicOn', v), 'Música')),
      slider('musicVolume', 'Volume da música'),
      row('Efeitos sonoros', toggle(s.sfxOn, (v) => set('sfxOn', v), 'Efeitos sonoros')),
      slider('sfxVolume', 'Volume dos efeitos'),
      row('Vibração', toggle(s.vibration, (v) => set('vibration', v), 'Vibração')),
    ),
    h(
      'div',
      { class: 'panel' },
      h('h3', {}, '🎮 Controles'),
      row('Tipo', seg(s.controlScheme, [['dpad', 'Setas'], ['joystick', 'Joystick']], (v) => set('controlScheme', v))),
      row('Tamanho', seg(s.controlSize, [['p', 'P'], ['m', 'M'], ['g', 'G']], (v) => set('controlSize', v))),
      row('Deslizar corre até a curva', toggle(s.swipeRuns, (v) => set('swipeRuns', v), 'Deslizar corre até a curva')),
      row('Pegadinhas no caminho', toggle(s.footprints, (v) => set('footprints', v), 'Pegadinhas no caminho')),
      row('Mostrar cronômetro', toggle(s.showTimer, (v) => set('showTimer', v), 'Mostrar cronômetro')),
    ),
    h(
      'div',
      { class: 'panel' },
      h('h3', {}, '👨‍👩‍👧 Área dos pais'),
      h('p', { style: { margin: '0 0 12px', fontSize: '16px' } }, 'Sem anúncios, sem compras e sem internet depois de instalado. O progresso fica salvo só neste aparelho.'),
      button('Apagar progresso', {
        color: 'red',
        wide: true,
        onClick: () => {
          // Confirmação dupla para evitar toques acidentais da criança.
          const a = Math.floor(Math.random() * 5) + 3;
          const b = Math.floor(Math.random() * 5) + 2;
          const ans = window.prompt(`Para apagar todo o progresso, quanto é ${a} + ${b}?`);
          if (ans !== null && Number(ans) === a + b) {
            progress.reset();
            router.go('home');
          }
        },
      }),
    ),
  );
}
