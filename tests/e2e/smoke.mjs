// Teste ponta a ponta: abre o jogo num celular emulado, toca em JOGAR e
// termina a fase 1 usando SOMENTE toques no D-pad. Depois confere o salvamento
// e se o jogo funciona offline (PWA).
// Uso: npm run build && npm run test:e2e
import { chromium, devices } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'error' });
const url = 'http://localhost:4179/';
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['Pixel 7'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let ok = true;
const check = (cond, msg) => {
  console.log(`${cond ? '✅' : '❌'} ${msg}`);
  if (!cond) ok = false;
};

try {
  await page.goto(url);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'JOGAR', exact: true }).tap({ force: true });
  await page.waitForTimeout(1500);
  check(await page.locator('.dpad').isVisible(), 'D-pad visível');
  const labels = { up: 'Cima', down: 'Baixo', left: 'Esquerda', right: 'Direita' };
  const dirs = await page.evaluate(() => window.__patinho.solution(1));
  for (const d of dirs) {
    await page.getByRole('button', { name: labels[d], exact: true }).tap();
    await page.waitForTimeout(230);
  }
  await page.waitForTimeout(2200);
  check(await page.getByText('Fase Concluída!').isVisible(), 'tela de fase concluída apareceu');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('aventura-do-patinho:save')));
  check(save.unlocked === 2 && !!save.levels[1], 'progresso salvo e fase 2 liberada');

  // Parede: tentar andar contra a parede não muda a posição.
  await page.getByRole('button', { name: 'PRÓXIMA FASE' }).tap({ force: true });
  await page.waitForTimeout(1500);
  const before = await page.evaluate(() => ({ ...window.__patinho.game.scene.getScene('game').session.state }));
  const blockedDir = await page.evaluate(() => {
    const s = window.__patinho.game.scene.getScene('game');
    const { x, y } = s.session.state;
    const g = s.level.grid;
    return [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]].find(([, dx, dy]) => !g.isWalkable(x + dx, y + dy))[0];
  });
  await page.getByRole('button', { name: labels[blockedDir], exact: true }).tap();
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => ({ ...window.__patinho.game.scene.getScene('game').session.state }));
  check(before.x === after.x && before.y === after.y, 'patinho não atravessa a parede');

  // Fechar e reabrir mantém o progresso.
  await page.goto(url);
  await page.reload();
  await page.waitForTimeout(1500);
  check(await page.getByText('CONTINUAR · Fase 2').isVisible(), 'progresso mantido após fechar/reabrir');

  // Offline.
  await page.waitForTimeout(1500);
  const sw = await page.evaluate(() => navigator.serviceWorker?.controller != null || navigator.serviceWorker?.ready.then(() => true));
  await ctx.setOffline(true);
  await page.goto(url);
  await page.reload();
  await page.waitForTimeout(1500);
  check(sw && (await page.getByRole('button', { name: 'JOGAR', exact: true }).isVisible()), 'abre sem internet (service worker)');
  check(errors.length === 0, `sem erros de JavaScript ${errors.join(' | ')}`);
} catch (e) {
  console.error(e);
  ok = false;
} finally {
  await browser.close();
  server.httpServer.close();
}
process.exit(ok ? 0 : 1);
