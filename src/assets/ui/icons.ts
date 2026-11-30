/** Ícones da interface (SVG inline, traço grosso no estilo do jogo). */
const I = (body: string, fill = 'none') =>
  `<svg class="ico" viewBox="0 0 32 32" fill="${fill}" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  play: I('<path d="M10 6 L26 16 L10 26Z" fill="currentColor"/>'),
  pause: I('<path d="M11 7v18M21 7v18"/>'),
  restart: I('<path d="M25 16a9 9 0 1 1-3-6.7"/><path d="M23 4v6h-6"/>'),
  hint: I('<path d="M16 4a8 8 0 0 0-5 14.2V21h10v-2.8A8 8 0 0 0 16 4z" fill="#FFF3BF"/><path d="M12 25h8M13 28.5h6"/>'),
  home: I('<path d="M5 15 16 6l11 9"/><path d="M8 13v13h16V13" fill="#fff"/><path d="M14 26v-6h4v6"/>'),
  back: I('<path d="M19 6 9 16l10 10"/>'),
  next: I('<path d="M13 6l10 10-10 10"/>'),
  gear: I('<circle cx="16" cy="16" r="4.5"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8"/>'),
  map: I('<path d="M4 8l8-3 8 3 8-3v19l-8 3-8-3-8 3z"/><path d="M12 5v19M20 8v19"/>'),
  help: I('<circle cx="16" cy="16" r="12"/><path d="M12.5 12.5a3.6 3.6 0 1 1 5 3.3c-1 .5-1.5 1.2-1.5 2.4"/><circle cx="16" cy="23" r="0.6" fill="currentColor"/>'),
  sound: I('<path d="M5 12h5l7-6v20l-7-6H5z" fill="currentColor"/><path d="M22 11a6 6 0 0 1 0 10M25 8a10 10 0 0 1 0 16"/>'),
  mute: I('<path d="M5 12h5l7-6v20l-7-6H5z" fill="currentColor"/><path d="M22 12l6 8M28 12l-6 8"/>'),
  up: I('<path d="M6 21 16 10l10 11"/>'),
  down: I('<path d="M6 11l10 11 10-11"/>'),
  left: I('<path d="M21 6 10 16l11 10"/>'),
  right: I('<path d="M11 6l11 10-11 10"/>'),
  lock: `<svg class="lock" viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="14" width="20" height="15" rx="4" fill="#CBD5E1" stroke="#3B2F2F" stroke-width="3"/><path d="M10 14v-3a6 6 0 0 1 12 0v3" fill="none" stroke="#3B2F2F" stroke-width="3"/><circle cx="16" cy="21" r="2.4" fill="#3B2F2F"/></svg>`,
  shirt: I('<path d="M11 5 5 9l3 6 3-1v13h10V14l3 1 3-6-6-4c-1 2-3 3-5 3s-4-1-5-3z" fill="#fff"/>'),
  medal: I('<path d="M10 3l3 8M22 3l-3 8"/><circle cx="16" cy="19" r="8" fill="#FFD43B"/><path d="M16 15l1.3 2.6 2.8.4-2 2 .5 2.8-2.6-1.4-2.6 1.4.5-2.8-2-2 2.8-.4z" fill="#fff" stroke-width="1.2"/>'),
  megaphone: I('<path d="M5 13v6h4l11 6V7L9 13z" fill="#fff"/><path d="M24 12a5 5 0 0 1 0 8M9 19l2 7h3l-1-6"/>'),
  smile: I('<circle cx="16" cy="16" r="12"/><path d="M11 19c2.5 3 7.5 3 10 0"/><circle cx="12" cy="13" r="0.6" fill="currentColor"/><circle cx="20" cy="13" r="0.6" fill="currentColor"/>'),
  close: I('<path d="M9 9l14 14M23 9 9 23"/>'),
  download: I('<path d="M16 5v15M9 14l7 7 7-7M6 27h20"/>'),
  share: I('<circle cx="8" cy="16" r="3.5"/><circle cx="24" cy="8" r="3.5"/><circle cx="24" cy="24" r="3.5"/><path d="M11 14.5l9.5-5M11 17.5l9.5 5"/>'),
};
