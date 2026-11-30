import { describe, it, expect } from 'vitest';
import { ProgressStore, migrate, SAVE_KEY } from '../src/storage/progress';
import { MemoryStore } from '../src/storage/storage';
import { awardMedals, MEDALS } from '../src/services/achievements';

describe('Progresso e salvamento', () => {
  it('começa só com a fase 1 liberada', () => {
    const p = new ProgressStore(new MemoryStore());
    expect(p.isUnlocked(1)).toBe(true);
    expect(p.isUnlocked(2)).toBe(false);
    expect(p.continueLevel()).toBe(1);
  });

  it('concluir uma fase libera a próxima (em ordem) e mundos novos a cada 10', () => {
    const p = new ProgressStore(new MemoryStore());
    for (let n = 1; n <= 9; n++) expect(p.completeLevel(n, 2, 5000, 3, false).unlockedLevel).toBe(n + 1);
    const r = p.completeLevel(10, 3, 5000, 3, true);
    expect(r.unlockedLevel).toBe(11);
    expect(r.unlockedWorld).toBe(2);
    expect(p.isUnlocked(11)).toBe(true);
    expect(p.isUnlocked(12)).toBe(false);
    expect(p.starsInWorld(1)).toBe(21);
  });

  it('pode repetir fases: guarda melhor estrela e melhor tempo', () => {
    const p = new ProgressStore(new MemoryStore());
    p.completeLevel(1, 3, 9000, 1, true);
    const r = p.completeLevel(1, 1, 4000, 1, false);
    expect(r.firstTime).toBe(false);
    expect(r.unlockedLevel).toBeNull();
    expect(p.get().levels[1]).toMatchObject({ stars: 3, bestTimeMs: 4000, plays: 2, allCoins: true });
    expect(p.get().unlocked).toBe(2);
  });

  it('salva automaticamente e restaura ao "reabrir o navegador"', () => {
    const store = new MemoryStore();
    const p = new ProgressStore(store);
    p.completeLevel(1, 3, 4000, 2, true);
    p.update((d) => (d.settings.musicOn = false));
    expect(store.getItem(SAVE_KEY)).toContain('"unlocked":2');
    const reopened = new ProgressStore(store);
    expect(reopened.get().unlocked).toBe(2);
    expect(reopened.get().wallet).toBe(2);
    expect(reopened.get().settings.musicOn).toBe(false);
  });

  it('dados corrompidos não quebram o jogo', () => {
    const store = new MemoryStore();
    store.setItem(SAVE_KEY, '{isso não é json');
    expect(new ProgressStore(store).get().unlocked).toBe(1);
    const m = migrate({ unlocked: 999, wallet: -5, levels: { 3: { stars: 9 }, 200: { stars: 1 } }, skin: 5 });
    expect(m.unlocked).toBe(100);
    expect(m.wallet).toBe(0);
    expect(m.levels[3].stars).toBe(3);
    expect(m.levels[200]).toBeUndefined();
    expect(m.skin).toBe('classico');
  });

  it('armazenamento cheio/bloqueado não impede de jogar', () => {
    const broken = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => undefined };
    const p = new ProgressStore(broken);
    expect(() => p.completeLevel(1, 1, 1000, 0, false)).not.toThrow();
    expect(p.isUnlocked(2)).toBe(true);
  });

  it('moedas compram itens; sem saldo não compra', () => {
    const p = new ProgressStore(new MemoryStore());
    p.completeLevel(1, 1, 1000, 30, true);
    expect(p.spend(25)).toBe(true);
    expect(p.spend(25)).toBe(false);
    expect(p.get().wallet).toBe(5);
  });

  it('medalhas são concedidas uma única vez', () => {
    const p = new ProgressStore(new MemoryStore());
    p.completeLevel(1, 3, 1000, 1, true);
    let won: string[] = [];
    p.update((d) => (won = awardMedals(d, { lastLevel: 1, lastTimeMs: 1000, lastPar: 30 }).map((m) => m.id)));
    expect(won).toContain('primeiro-passo');
    expect(won).toContain('veloz');
    p.update((d) => (won = awardMedals(d).map((m) => m.id)));
    expect(won).toHaveLength(0);
    expect(MEDALS.length).toBeGreaterThanOrEqual(15);
  });
});
