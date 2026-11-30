import { describe, it, expect } from 'vitest';
import { buildLevel, generateLevel, isCut, TOTAL_LEVELS } from '../src/game/levels/buildLevel';
import { solve, findSoftlock, reachableTiles } from '../src/game/systems/solver';
import { levelSpec } from '../src/game/levels/worlds';
import { Tile } from '../src/game/mazes/grid';
import type { Level } from '../src/game/levels/types';

const levels: Level[] = Array.from({ length: TOTAL_LEVELS }, (_, i) => buildLevel(i + 1));
const id = (l: Level, p: { x: number; y: number }) => p.y * l.grid.width + p.x;

describe('As 100 fases', () => {
  it('existem exatamente 100 fases em 10 mundos de 10', () => {
    expect(levels).toHaveLength(100);
    for (let w = 1; w <= 10; w++) expect(levels.filter((l) => l.world === w)).toHaveLength(10);
    expect(() => buildLevel(0)).toThrow();
    expect(() => buildLevel(101)).toThrow();
  });

  it('são determinísticas (mesma semente = mesmo mapa)', () => {
    for (const n of [1, 17, 42, 63, 88, 100]) {
      const a = buildLevel(n);
      const b = generateLevel(n);
      expect(Buffer.from(b.grid.tiles).equals(Buffer.from(a.grid.tiles))).toBe(true);
      expect(b.coins).toEqual(a.coins);
      expect(b.start).toEqual(a.start);
    }
  });

  it('todos os 100 mapas são diferentes entre si', () => {
    const sigs = new Set(levels.map((l) => `${l.grid.width}x${l.grid.height}:${Buffer.from(l.grid.tiles).toString('base64')}`));
    expect(sigs.size).toBe(100);
  });

  it.each(levels.map((l) => [l.number, l] as const))('fase %i tem solução e nunca trava', (_n, l) => {
    const sol = solve(l);
    expect(sol, 'sem solução').not.toBeNull();
    expect(sol!.trail.at(-1)).toEqual(l.exit);
    expect(findSoftlock(l), 'existe estado sem saída').toBeNull();
  });

  it('início, saída e itens ficam em tiles caminháveis e não se sobrepõem', () => {
    for (const l of levels) {
      const points = [l.start, l.exit, ...l.coins, ...l.keys, ...l.chests, ...(l.goldKey ? [l.goldKey] : []), ...l.tunnels.flatMap((t) => [t.a, t.b])];
      for (const p of points) expect(l.grid.isWalkable(p.x, p.y), `fase ${l.number} ${JSON.stringify(p)}`).toBe(true);
      const ids = points.map((p) => id(l, p));
      expect(new Set(ids).size, `sobreposição na fase ${l.number}`).toBe(ids.length);
      for (const t of l.timed) expect(l.grid.isWalkable(t.x, t.y)).toBe(true);
    }
  });

  it('todas as moedas, chaves e baús são alcançáveis (mesmo evitando os bichinhos)', () => {
    for (const l of levels) {
      const blocked = new Set(l.patrollers.flatMap((p) => p.path.map((q) => id(l, q))));
      const reach = reachableTiles(l, { blocked });
      for (const p of [...l.coins, ...l.keys, ...l.chests, ...(l.goldKey ? [l.goldKey] : []), l.exit]) expect(reach.has(id(l, p)), `fase ${l.number}`).toBe(true);
    }
  });

  it('cada porta é obrigatória: sem a chave não se chega à saída', () => {
    let doors = 0;
    for (const l of levels) {
      expect(l.doors.length).toBe(levelSpec(l.number).doors);
      expect(l.keys.length).toBe(l.doors.length);
      for (const d of l.doors) {
        doors++;
        expect(l.grid.get(d.x, d.y)).toBe(Tile.Door);
        expect(l.keys.some((k) => k.color === d.color)).toBe(true);
      }
      if (l.doors.length) {
        // Remove a chave da primeira porta: a fase deve ficar impossível.
        const withoutKey: Level = { ...l, keys: l.keys.filter((k) => k.color !== l.doors[0].color) };
        expect(solve(withoutKey), `fase ${l.number}`).toBeNull();
      }
    }
    expect(doors).toBeGreaterThan(20);
  });

  it('patrulheiros andam fora do caminho necessário e nunca bloqueiam a única passagem', () => {
    for (const l of levels) {
      if (!l.patrollers.length) continue;
      const blocked = new Set(l.patrollers.flatMap((p) => p.path.map((q) => id(l, q))));
      expect(solve(l, { blocked }), `fase ${l.number}`).not.toBeNull();
      expect(isCut(l.grid, l.start, blocked), `fase ${l.number}`).toBe(false);
      for (const p of l.patrollers) expect(p.path.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('cada mundo apresenta suas mecânicas', () => {
    const w = (n: number) => levels.filter((l) => l.world === n);
    expect(w(3).every((l) => l.grid.tiles.includes(Tile.Water) && l.grid.tiles.includes(Tile.Bridge))).toBe(true);
    expect(w(5).every((l) => l.doors.length >= 1)).toBe(true);
    expect(w(6).every((l) => l.tunnels.length >= 1)).toBe(true);
    expect(w(6).slice(1).every((l) => l.timed.length >= 1)).toBe(true);
    expect(w(7).every((l) => l.chests.length >= 1 && l.goldKey)).toBe(true);
    expect(w(8).every((l) => l.grid.tiles.includes(Tile.Ice))).toBe(true);
    expect(w(8).slice(2).every((l) => l.patrollers.length >= 1)).toBe(true);
    expect(w(9).every((l) => l.timed.length >= 2 && l.grid.tiles.includes(Tile.Water))).toBe(true);
    const finale = levels[99];
    expect(finale.doors.length && finale.tunnels.length && finale.timed.length && finale.patrollers.length && finale.chests.length).toBeTruthy();
  });

  it('a dificuldade cresce de mundo para mundo (em várias dimensões)', () => {
    const avg = (w: number, f: (l: Level) => number) => levels.filter((l) => l.world === w).reduce((a, l) => a + f(l), 0) / 10;
    const diffs = Array.from({ length: 10 }, (_, i) => avg(i + 1, (l) => l.metrics.difficulty));
    for (let i = 1; i < 10; i++) expect(diffs[i], `mundo ${i + 1}`).toBeGreaterThan(diffs[i - 1] * 0.9);
    expect(diffs[9]).toBeGreaterThan(diffs[0] * 4);
    expect(Math.max(...diffs)).toBe(diffs[9]);
    // Mundo 1: pequeno e com poucas decisões; fase 1 trivial.
    expect(levels[0].metrics.decisions).toBe(0);
    expect(levels[0].metrics.cells).toBeLessThanOrEqual(6);
    expect(avg(1, (l) => l.metrics.junctions)).toBeLessThan(avg(4, (l) => l.metrics.junctions));
    expect(avg(1, (l) => l.metrics.deadEnds)).toBeLessThan(avg(10, (l) => l.metrics.deadEnds));
    expect(avg(1, (l) => l.metrics.cells)).toBeLessThan(avg(10, (l) => l.metrics.cells));
  });
});
