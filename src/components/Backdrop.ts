import { h } from './ui';
import { themeFor } from '../assets/worlds/themes';

/** Céu, sol, nuvens e colinas do mundo atual (CSS/SVG: leve e nítido). */
export class Backdrop {
  el: HTMLElement;
  private hills: SVGSVGElement;

  constructor() {
    this.el = h('div', { class: 'backdrop' }, h('div', { class: 'sun' }));
    for (let i = 0; i < 4; i++) {
      const w = 90 + ((i * 47) % 70);
      this.el.append(
        h('div', {
          class: 'cloud',
          style: { width: `${w}px`, height: `${w * 0.34}px`, top: `${8 + i * 9}%`, animationDuration: `${55 + i * 17}s`, animationDelay: `${-i * 19}s`, opacity: String(0.75 + (i % 2) * 0.2) },
        }),
      );
    }
    this.hills = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.hills.setAttribute('class', 'hills');
    this.hills.setAttribute('viewBox', '0 0 400 140');
    this.hills.setAttribute('preserveAspectRatio', 'none');
    this.el.append(this.hills);
    this.setWorld(1);
  }

  setWorld(world: number) {
    const t = themeFor(world);
    this.el.style.setProperty('--sky-top', t.skyTop);
    this.el.style.setProperty('--sky-bottom', t.skyBottom);
    this.el.classList.toggle('dark', world === 6);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.skyTop);
    this.hills.innerHTML = `
      <path d="M0 70 Q60 20 130 60 T260 50 T400 60 V140 H0Z" fill="${t.hills[0]}"/>
      <path d="M0 100 Q80 60 170 95 T330 85 T400 90 V140 H0Z" fill="${t.hills[1]}"/>
      <path d="M0 70 Q60 20 130 60 T260 50 T400 60" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="3"/>`;
  }
}
