/**
 * Adaptador de armazenamento. Usa localStorage quando disponível e cai para
 * memória (ex.: navegação privada com armazenamento bloqueado) sem quebrar o jogo.
 */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStore implements KeyValueStore {
  private data = new Map<string, string>();
  getItem(k: string) {
    return this.data.has(k) ? this.data.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

export function detectStore(): KeyValueStore {
  try {
    const ls = globalThis.localStorage;
    const probe = '__patinho_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    // Pede ao navegador para não apagar os dados (progresso da criança!).
    void globalThis.navigator?.storage?.persist?.().catch(() => undefined);
    return ls;
  } catch {
    return new MemoryStore();
  }
}
