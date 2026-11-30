/** Registra o service worker (funciona offline após o primeiro carregamento). */
export function registerPwa() {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  import('virtual:pwa-register')
    .then(({ registerSW }) => registerSW({ immediate: true }))
    .catch(() => undefined);
}
