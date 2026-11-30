import { progress } from '../services/state';
import type { SaveData } from '../storage/progress';

/** Executa `fn` agora e a cada mudança no progresso salvo. Retorna o cancelamento. */
export function useProgress(fn: (d: Readonly<SaveData>) => void) {
  fn(progress.get());
  const off = progress.subscribe(fn);
  return () => {
    off();
  };
}
