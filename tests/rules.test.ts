import { describe, it, expect } from 'vitest';
import { buildLevel } from '../src/game/levels/buildLevel';
import { applyMove } from '../src/game/systems/rules';
import { GameSession, computeStars, timedOpenAt, CHEST_COINS } from '../src/game/systems/GameSession';
import { solve } from '../src/game/systems/solver';
import { DIRS, DELTA, Tile, TileGrid } from '../src/game/mazes/grid';
import { GOLD_BIT, keyBit, type Level } from '../src/game/levels/types';

/** Monta uma fase pequena à mão a partir de um desenho ASCII. */
function fromAscii(rows: string[], extra: Partial<Level> = {}): Level {
  const g = new TileGrid(rows[0].length, rows.length);
  let start = { x: 0, y: 0 };
  let exit = { x: 0, y: 0 };
  rows.forEach((r, y) =>
    [...r].forEach((c, x) => {
      const t = c === '#' ? Tile.Wall : c === '~' ? Tile.Water : c === '*' ? Tile.Ice : c === 'D' ? Tile.Door : c === '=' ? Tile.Bridge : Tile.Floor;
      g.set(x, y, t);
      if (c === 'S') start = { x, y };
      if (c === 'E') exit = { x, y };
    }),
  );
  return {
    number: 1, world: 1, indexInWorld: 0, seed: 1, spec: {} as Level['spec'], grid: g, start, exit,
    coins: [], keys: [], doors: [], goldKey: null, chests: [], tunnels: [], timed: [], patrollers: [], parTime: 30,
    metrics: {} as Level['metrics'], ...extra,
  };
}

describe('Regras de movimento', () => {
  it('o patinho nunca atravessa paredes ou água (todas as fases, todos os tiles)', () => {
    for (let n = 1; n <= 100; n++) {
      const l = buildLevel(n);
      const g = l.grid;
      g.forEach((x, y) => {
        if (!g.isWalkable(x, y)) return;
        for (const d of DIRS) {
          const tx = x + DELTA[d].x;
          const ty = y + DELTA[d].y;
          const out = applyMove(l, { x, y, keys: 0xff }, d);
          const t = g.get(tx, ty);
          if (t === Tile.Wall || t === Tile.Water || !g.inBounds(tx, ty)) {
            expect(out.moved).toBe(false);
            expect(out.state).toMatchObject({ x, y });
          }
          for (const e of out.events) if (e.type === 'step') expect(g.isWalkable(e.x, e.y)).toBe(true);
        }
      });
    }
  });

  it('anda um tile por vez no chão comum', () => {
    const l = fromAscii(['#####', '#S E#', '#####']);
    const out = applyMove(l, { ...l.start, keys: 0 }, 'right');
    expect(out.moved).toBe(true);
    expect(out.state).toMatchObject({ x: 2, y: 1 });
    expect(applyMove(l, { ...l.start, keys: 0 }, 'up').blocked).toBe('wall');
  });

  it('porta só abre com a chave da mesma cor', () => {
    const l = fromAscii(['######', '#S DE#', '######'], {
      doors: [{ x: 3, y: 1, color: 'red' }],
      keys: [{ x: 2, y: 1, color: 'red' }],
    });
    const blocked = applyMove(l, { x: 2, y: 1, keys: 0 }, 'right');
    expect(blocked.moved).toBe(false);
    expect(blocked.blocked).toBe('door');
    expect(applyMove(l, { x: 2, y: 1, keys: keyBit('blue') }, 'right').moved).toBe(false);
    const ok = applyMove(l, { x: 2, y: 1, keys: keyBit('red') }, 'right');
    expect(ok.moved).toBe(true);
    expect(ok.events.some((e) => e.type === 'door')).toBe(true);
    // Pegando a chave pelo caminho, a sessão consegue terminar.
    const s = new GameSession(l);
    const r1 = s.move('right');
    expect(r1.events.some((e) => e.type === 'key')).toBe(true);
    s.move('right');
    const r3 = s.move('right');
    expect(r3.events.some((e) => e.type === 'win')).toBe(true);
    expect(s.finished).toBe(true);
  });

  it('no gelo o patinho desliza até bater e para no chão comum', () => {
    const l = fromAscii(['########', '#S***  #', '#     E#', '########']);
    const out = applyMove(l, { ...l.start, keys: 0 }, 'right');
    expect(out.state).toMatchObject({ x: 5, y: 1 });
    const slide = out.events.filter((e) => e.type === 'step');
    expect(slide).toHaveLength(4);
    const l2 = fromAscii(['#####', '#S**#', '#  E#', '#####']);
    expect(applyMove(l2, { ...l2.start, keys: 0 }, 'right').state).toMatchObject({ x: 3, y: 1 });
  });

  it('túnel leva ao outro túnel da mesma cor', () => {
    const l = fromAscii(['#######', '#S #  #', '### # #', '#E    #', '#######'], { tunnels: [{ a: { x: 2, y: 1 }, b: { x: 1, y: 3 }, color: 0 }] });
    const out = applyMove(l, { ...l.start, keys: 0 }, 'right');
    expect(out.events.some((e) => e.type === 'teleport')).toBe(true);
  });

  it('obstáculo temporizado bloqueia quando fechado e libera quando abre', () => {
    const l = fromAscii(['#####', '#S E#', '#####'], { timed: [{ x: 2, y: 1, period: 1000, openFraction: 0.5, offset: 0 }] });
    expect(timedOpenAt(l.timed[0], 100)).toBe(true);
    expect(timedOpenAt(l.timed[0], 700)).toBe(false);
    const s = new GameSession(l);
    s.tick(700);
    expect(s.move('right').outcome.blocked).toBe('timed');
    s.tick(400);
    expect(s.move('right').outcome.moved).toBe(true);
  });

  it('baú só abre com a chave dourada e dá moedas', () => {
    const l = fromAscii(['#######', '#S  E #', '#######'], { chests: [{ x: 3, y: 1 }], goldKey: { x: 2, y: 1 } });
    const s = new GameSession(l);
    s.move('right');
    expect(s.state.keys & GOLD_BIT).toBeTruthy();
    const r = s.move('right');
    expect(r.events.some((e) => e.type === 'chest')).toBe(true);
    expect(s.coinsCollected).toBe(CHEST_COINS);
    const l2 = fromAscii(['#######', '#S E  #', '#######'], { chests: [{ x: 2, y: 1 }] });
    const s2 = new GameSession(l2);
    expect(s2.move('right').events.some((e) => e.type === 'chestLocked')).toBe(true);
  });

  it('jogar a solução de cada fase pela sessão termina a fase', () => {
    for (const n of [1, 10, 25, 41, 55, 66, 77, 85, 99, 100]) {
      const l = buildLevel(n);
      const s = new GameSession(l);
      const sol = solve(l)!;
      for (const d of sol.dirs) s.move(d);
      expect(s.finished, `fase ${n}`).toBe(true);
    }
  });

  it('estrelas: 1 por chegar, +1 todas as moedas, +1 no tempo', () => {
    const l = buildLevel(5);
    expect(computeStars(l, { collectedAll: false, elapsedMs: 999999 })).toBe(1);
    expect(computeStars(l, { collectedAll: true, elapsedMs: 999999 })).toBe(2);
    expect(computeStars(l, { collectedAll: true, elapsedMs: 1000 })).toBe(3);
  });

  it('dica mostra só um pedaço do caminho, a partir de onde o patinho está', () => {
    const l = buildLevel(30);
    const s = new GameSession(l);
    const hint = s.hint(5);
    const full = solve(l)!.trail;
    expect(hint.length).toBeLessThanOrEqual(5);
    expect(hint.length).toBeLessThan(full.length - 1);
    expect(hint[0]).toEqual(full[1]);
    expect(s.hintsUsed).toBe(1);
  });
});
