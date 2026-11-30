/**
 * Botão "segurável": dispara ao tocar e mantém ativo enquanto o dedo estiver
 * pressionado (o patinho continua andando). Tolerante: o dedo pode escorregar
 * para fora do botão sem parar de repente.
 */
export function useHold(btn: HTMLElement, onPress: () => void, onRelease: () => void) {
  let active: number | null = null;
  const press = (e: PointerEvent) => {
    e.preventDefault();
    if (active !== null) return;
    active = e.pointerId;
    try {
      btn.setPointerCapture(e.pointerId);
    } catch {
      /* jsdom/navegadores antigos */
    }
    btn.classList.add('pressed');
    onPress();
  };
  const release = (e: PointerEvent) => {
    if (active !== e.pointerId) return;
    active = null;
    btn.classList.remove('pressed');
    onRelease();
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', release);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  return () => {
    btn.removeEventListener('pointerdown', press);
    btn.removeEventListener('pointerup', release);
    btn.removeEventListener('pointercancel', release);
    btn.removeEventListener('lostpointercapture', release);
  };
}
