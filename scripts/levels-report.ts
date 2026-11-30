import { buildLevel } from '../src/game/levels/buildLevel';
import { Tile } from '../src/game/mazes/grid';

const t0 = Date.now();
const rows: string[] = [];
for (let n = 1; n <= 100; n++) {
  const t = Date.now();
  const l = buildLevel(n);
  const m = l.metrics;
  rows.push(
    `${String(n).padStart(3)} W${l.world} ${l.grid.width}x${l.grid.height} sol=${m.solutionLength} dec=${m.decisions} dead=${m.deadEnds} jn=${m.junctions} keys=${l.keys.length}/${l.spec.doors} tun=${l.tunnels.length} timed=${l.timed.length}/${l.spec.timed} pat=${l.patrollers.length}/${l.spec.patrollers} chest=${l.chests.length} coins=${l.coins.length}/${l.spec.coins} diff=${m.difficulty} par=${l.parTime}s ${Date.now() - t}ms`,
  );
}
console.log(rows.join('\n'));
console.log('total', Date.now() - t0, 'ms');
if (process.argv.includes('--draw')) {
  const n = Number(process.argv[process.argv.indexOf('--draw') + 1]);
  const l = buildLevel(n);
  const ch: Record<number, string> = { [Tile.Wall]: '█', [Tile.Floor]: ' ', [Tile.Water]: '~', [Tile.Bridge]: '=', [Tile.Ice]: '·', [Tile.Door]: 'D' };
  for (let y = 0; y < l.grid.height; y++) {
    let s = '';
    for (let x = 0; x < l.grid.width; x++) {
      if (l.start.x === x && l.start.y === y) s += 'S';
      else if (l.exit.x === x && l.exit.y === y) s += 'E';
      else if (l.keys.some((k) => k.x === x && k.y === y)) s += 'k';
      else if (l.coins.some((k) => k.x === x && k.y === y)) s += 'o';
      else if (l.timed.some((k) => k.x === x && k.y === y)) s += 'T';
      else if (l.patrollers.some((p) => p.path.some((k) => k.x === x && k.y === y))) s += 'P';
      else if (l.tunnels.some((p) => (p.a.x === x && p.a.y === y) || (p.b.x === x && p.b.y === y))) s += '@';
      else s += ch[l.grid.get(x, y)];
    }
    console.log(s);
  }
}
