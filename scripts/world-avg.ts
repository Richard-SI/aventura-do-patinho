import { buildLevel } from '../src/game/levels/buildLevel';
for (let w = 1; w <= 10; w++) {
  let d = 0;
  for (let i = 1; i <= 10; i++) d += buildLevel((w - 1) * 10 + i).metrics.difficulty;
  console.log(w, d / 10);
}
