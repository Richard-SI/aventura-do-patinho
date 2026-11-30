import type Phaser from 'phaser';
import { h, button, img } from './ui';
import { duckSvg, hatSvg } from '../assets/characters/duck';
import { skinById, SKINS } from '../services/shop';
import { progress } from '../services/state';
import { audio } from '../services/audio';
import type { Router } from './router';
import type { Backdrop } from './Backdrop';

function loadImg(svg: string): Promise<HTMLImageElement> {
  return new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

/** Desenha o certificado de conclusão (pode ser salvo como imagem). */
export async function drawCertificate(canvas: HTMLCanvasElement, name: string, stars: number, dateStr: string) {
  const W = 1200;
  const H = 850;
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#FFF9DB');
  grad.addColorStop(1, '#FFE8CC');
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);
  // Moldura ondulada.
  c.lineWidth = 16;
  c.strokeStyle = '#F59F00';
  c.strokeRect(30, 30, W - 60, H - 60);
  c.lineWidth = 5;
  c.strokeStyle = '#3B2F2F';
  c.strokeRect(54, 54, W - 108, H - 108);
  const colors = ['#FF6B6B', '#FFD43B', '#51CF66', '#4DABF7', '#B197FC'];
  for (let i = 0; i < 40; i++) {
    c.fillStyle = colors[i % colors.length];
    c.beginPath();
    c.arc(30 + ((W - 60) / 39) * i, 30, 9, 0, Math.PI * 2);
    c.arc(30 + ((W - 60) / 39) * i, H - 30, 9, 0, Math.PI * 2);
    c.fill();
  }
  c.textAlign = 'center';
  c.fillStyle = '#3B2F2F';
  c.font = '700 74px Fredoka, sans-serif';
  c.fillText('Certificado de Campeão', W / 2, 170);
  c.font = '500 34px Fredoka, sans-serif';
  c.fillText('Aventura do Patinho', W / 2, 225);
  c.font = '500 32px Fredoka, sans-serif';
  c.fillText('Certificamos que', W / 2, 330);
  c.font = '700 80px Fredoka, sans-serif';
  c.fillStyle = '#E8590C';
  c.fillText(name || 'Nosso Campeão', W / 2, 425);
  c.fillStyle = '#3B2F2F';
  c.font = '500 32px Fredoka, sans-serif';
  c.fillText('completou as 100 fases e levou o patinho até a grande festa!', W / 2, 500);
  c.font = '700 40px Fredoka, sans-serif';
  c.fillText(`⭐ ${stars} estrelas`, W / 2, 580);
  c.font = '500 26px Fredoka, sans-serif';
  c.fillText(dateStr, W / 2, 740);
  const duck = await loadImg(duckSvg(skinById('dourado'), 'happy', 256));
  const crown = await loadImg(hatSvg('coroa', 256)!);
  c.drawImage(duck, 90, 520, 220, 248);
  c.drawImage(crown, 90, 520, 220, 248);
  const duck2 = await loadImg(duckSvg(SKINS[0], 'happy', 256));
  c.save();
  c.translate(W - 90, 520);
  c.scale(-1, 1);
  c.drawImage(duck2, 0, 0, 220, 248);
  c.restore();
}

/** Comemoração final: festa, créditos e certificado. */
export function Ending(router: Router, game: Phaser.Game, backdrop: Backdrop): { el: HTMLElement; destroy: () => void } {
  backdrop.setWorld(10);
  const d = progress.get();
  const canvas = h('canvas', { 'aria-label': 'Certificado de conclusão' });
  const input = h('input', { type: 'text', maxlength: '24', placeholder: 'Escreva seu nome', value: d.playerName, 'aria-label': 'Nome para o certificado' });
  const date = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const redraw = () => void drawCertificate(canvas, input.value.trim(), progress.totalStars(), date);
  input.addEventListener('input', () => {
    progress.update((x) => (x.playerName = input.value.trim()));
    redraw();
  });
  void document.fonts?.ready.then(redraw);
  redraw();

  const fx = game.scene.getScene('fx') as Phaser.Scene | null;
  const party = window.setInterval(() => fx?.events.emit('confetti'), 2600);
  fx?.events.emit('confetti');
  audio.play('fanfare');

  const parade = h('div', { style: { display: 'flex', justifyContent: 'center', gap: '4px', flexWrap: 'wrap' } }, ...SKINS.map((s, i) => h('div', { class: 'win-duck', style: { width: '64px', height: '72px', animationDelay: `${i * 0.08}s` } }, img(duckSvg(s, 'happy', 96)))));
  parade.querySelectorAll('img').forEach((i) => Object.assign(i.style, { width: '100%', height: '100%' }));

  const el = h(
    'div',
    { class: 'screen ending' },
    h('h1', { class: 'logo-title', style: { fontSize: 'clamp(38px, 11vw, 70px)' } }, 'Parabéns!', h('small', {}, 'Você é campeão!')),
    parade,
    h('p', { class: 'credits' }, 'Você ajudou o patinho a atravessar jardins, florestas, lagos, montanhas, castelos, cavernas, ilhas, gelo e nuvens! 💛💛'),
    h('p', { class: 'credits', style: { fontWeight: '700', color: '#B45309' } }, '🎁 Presente: o Patinho Dourado foi liberado no guarda-roupa!'),
    input,
    h('div', { style: { height: '12px' } }),
    canvas,
    h('div', { style: { height: '16px' } }),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '380px' } },
      button('SALVAR CERTIFICADO', {
        color: 'orange',
        icon: 'download',
        wide: true,
        onClick: () => {
          const a = document.createElement('a');
          a.download = 'certificado-aventura-do-patinho.png';
          a.href = canvas.toDataURL('image/png');
          a.click();
        },
      }),
      button('VESTIR O PATINHO DOURADO', {
        color: 'yellow',
        wide: true,
        onClick: () => {
          progress.update((x) => {
            if (!x.ownedSkins.includes('dourado')) x.ownedSkins.push('dourado');
            x.skin = 'dourado';
          });
          router.go('wardrobe');
        },
      }),
      button('INÍCIO', { color: 'blue', icon: 'home', wide: true, onClick: () => router.go('home') }),
    ),
    h(
      'div',
      { class: 'panel', style: { marginTop: '20px', textAlign: 'center' } },
      h('h3', {}, '🎬 Créditos'),
      h('p', {}, 'Ideia: papai/mamãe e o pequeno jogador ❤️'),
      h('p', {}, 'Personagens, fases, músicas e sons: criados especialmente para este jogo.'),
      h('p', {}, 'Feito com Phaser, TypeScript e muito carinho.'),
    ),
  );
  return { el, destroy: () => window.clearInterval(party) };
}
