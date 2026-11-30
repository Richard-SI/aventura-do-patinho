import Phaser from 'phaser';
import { Tile } from '../mazes/grid';
import { Rng } from '../mazes/rng';
import type { Level } from '../levels/types';
import type { WorldTheme } from '../../assets/worlds/themes';

const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;

/** Tamanho base (px) de cada tile na textura do labirinto. */
export function baseTileSize(level: Level, targetPx = 64) {
  const maxDim = Math.max(level.grid.width, level.grid.height) + 1;
  // Desenha perto do tamanho final na tela (nítido), respeitando o limite de textura dos celulares.
  return Math.max(32, Math.min(Math.ceil(targetPx), 160, Math.floor(3800 / maxDim)));
}

type TileSet = Set<number>;

/**
 * Desenha o labirinto inteiro UMA vez numa RenderTexture (rápido em celulares:
 * nada é redesenhado a cada quadro).
 */
export function renderMaze(scene: Phaser.Scene, level: Level, theme: WorldTheme, T: number) {
  const g = level.grid;
  const W = g.width * T;
  const H = g.height * T;
  const pad = Math.round(T * 0.4);
  const rng = new Rng(level.seed ^ 0xa5a5);
  const gr = scene.make.graphics({}, false);
  const id = (x: number, y: number) => y * g.width + x;
  const at = (s: TileSet, x: number, y: number) => x >= 0 && y >= 0 && x < g.width && y < g.height && s.has(id(x, y));

  const water: TileSet = new Set();
  const walls: TileSet = new Set();
  const land: TileSet = new Set();
  g.forEach((x, y, t) => {
    if (t === Tile.Water) water.add(id(x, y));
    else land.add(id(x, y));
    if (t === Tile.Wall) walls.add(id(x, y));
  });
  const hasWater = water.size > 0;

  /** Camada de "bolhas" arredondadas que se fundem com os vizinhos. */
  const blob = (set: TileSet, color: number, offY: number, inset: number, r: number, alpha = 1) => {
    gr.fillStyle(color, alpha);
    for (const k of set) {
      const x = k % g.width;
      const y = (k / g.width) | 0;
      const px = pad + x * T;
      const py = pad + y * T + offY;
      gr.fillRoundedRect(px + inset, py + inset, T - 2 * inset, T - 2 * inset, r);
      const right = at(set, x + 1, y);
      const down = at(set, x, y + 1);
      if (right) gr.fillRect(px + T / 2, py + inset, T, T - 2 * inset);
      if (down) gr.fillRect(px + inset, py + T / 2, T - 2 * inset, T);
      if (right && down && at(set, x + 1, y + 1)) gr.fillRect(px + T / 2, py + T / 2, T, T);
    }
  };

  // 1) Moldura do tabuleiro.
  const fw = W + pad * 2;
  const fh = H + pad * 2;
  const shadow = Math.round(T * 0.22);
  gr.fillStyle(hex(theme.frameDark)).fillRoundedRect(0, shadow, fw, fh, pad * 1.4);
  gr.fillStyle(hex(theme.frame)).fillRoundedRect(0, 0, fw, fh, pad * 1.4);
  gr.fillStyle(0xffffff, 0.25).fillRoundedRect(pad * 0.5, pad * 0.25, fw - pad, pad * 0.35, pad * 0.2);

  // 2) Base: água (mundos de ilhas) ou chão.
  gr.fillStyle(hex(hasWater ? theme.water : theme.floor)).fillRoundedRect(pad, pad, W, H, T * 0.35);
  if (hasWater) {
    gr.lineStyle(Math.max(2, T * 0.05), hex(theme.waterLight), 0.7);
    for (const k of water) {
      if (!rng.chance(0.35)) continue;
      const px = pad + (k % g.width) * T + T * 0.2;
      const py = pad + ((k / g.width) | 0) * T + T * (0.3 + rng.next() * 0.4);
      gr.beginPath();
      gr.arc(px + T * 0.15, py, T * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      gr.strokePath();
      gr.beginPath();
      gr.arc(px + T * 0.45, py, T * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      gr.strokePath();
    }
    if (theme.decor === 'lilies' || theme.decor === 'shells') {
      for (const k of water) {
        if (!rng.chance(0.08)) continue;
        const cx = pad + (k % g.width) * T + T / 2;
        const cy = pad + ((k / g.width) | 0) * T + T / 2;
        gr.fillStyle(0x51cf66).slice(cx, cy, T * 0.26, 0.4, Math.PI * 2 - 0.1, false).fillPath();
        if (rng.chance(0.5)) gr.fillStyle(0xffc9de).fillCircle(cx + T * 0.08, cy - T * 0.08, T * 0.08);
      }
    }
    // Ilhas: margem escura + areia/grama.
    const landNoBridge: TileSet = new Set([...land].filter((k) => g.get(k % g.width, (k / g.width) | 0) !== Tile.Bridge));
    blob(landNoBridge, hex(theme.floorDot), T * 0.12, -T * 0.04, T * 0.3);
    blob(landNoBridge, hex(theme.floor), 0, -T * 0.04, T * 0.3);
  }

  // 3) Chão quadriculado suave com pontinhos.
  g.forEach((x, y, t) => {
    if (t !== Tile.Floor && t !== Tile.Door) return;
    const px = pad + x * T;
    const py = pad + y * T;
    if ((x + y) % 2 === 0) gr.fillStyle(hex(theme.floorAlt), 0.8).fillRoundedRect(px + 2, py + 2, T - 4, T - 4, T * 0.18);
    if (rng.chance(0.3)) gr.fillStyle(hex(theme.floorDot), 0.9).fillCircle(px + T * (0.25 + rng.next() * 0.5), py + T * (0.25 + rng.next() * 0.5), T * 0.04);
  });

  // 4) Gelo.
  g.forEach((x, y, t) => {
    if (t !== Tile.Ice) return;
    const px = pad + x * T;
    const py = pad + y * T;
    gr.fillStyle(hex(theme.ice)).fillRoundedRect(px + 1, py + 1, T - 2, T - 2, T * 0.12);
    gr.fillStyle(0xffffff, 0.85);
    gr.fillRoundedRect(px + T * 0.2, py + T * 0.22, T * 0.34, T * 0.07, T * 0.03);
    gr.fillRoundedRect(px + T * 0.42, py + T * 0.62, T * 0.3, T * 0.06, T * 0.03);
    gr.lineStyle(2, 0x74c0fc, 0.5).strokeRoundedRect(px + 2, py + 2, T - 4, T - 4, T * 0.12);
  });

  // 5) Pontes.
  g.forEach((x, y, t) => {
    if (t !== Tile.Bridge) return;
    const px = pad + x * T;
    const py = pad + y * T;
    const horizontal = g.isWalkable(x - 1, y) || g.isWalkable(x + 1, y);
    const rainbow = theme.decor === 'stars';
    const planks = 4;
    for (let i = 0; i < planks; i++) {
      const colors = [0xff8fa3, 0xffd43b, 0x69db7c, 0x74c0fc];
      const c = rainbow ? colors[i] : hex(theme.bridge);
      gr.fillStyle(c);
      if (horizontal) gr.fillRoundedRect(px + (i * T) / planks + 1, py + T * 0.12, T / planks - 2, T * 0.76, 3);
      else gr.fillRoundedRect(px + T * 0.12, py + (i * T) / planks + 1, T * 0.76, T / planks - 2, 3);
    }
    gr.fillStyle(0x7a4a24, rainbow ? 0 : 1);
    if (horizontal) {
      gr.fillRect(px - 1, py + T * 0.08, T + 2, T * 0.08);
      gr.fillRect(px - 1, py + T * 0.84, T + 2, T * 0.08);
    } else {
      gr.fillRect(px + T * 0.08, py - 1, T * 0.08, T + 2);
      gr.fillRect(px + T * 0.84, py - 1, T * 0.08, T + 2);
    }
  });

  // 6) Paredes com volume (sombra + face + brilho) e decoração do mundo.
  const inset = T * 0.05;
  const radius = T * 0.34;
  blob(walls, hex(theme.wallDark), T * 0.16, inset, radius);
  blob(walls, hex(theme.wall), 0, inset, radius);
  for (const k of walls) {
    const x = k % g.width;
    const y = (k / g.width) | 0;
    const px = pad + x * T;
    const py = pad + y * T;
    const cx = px + T / 2;
    const cy = py + T / 2;
    const topOpen = !at(walls, x, y - 1);
    if (topOpen) gr.fillStyle(hex(theme.wallLight), 0.9).fillRoundedRect(px + T * 0.18, py + T * 0.14, T * 0.4, T * 0.14, T * 0.07);
    switch (theme.wallStyle) {
      case 'hedge':
        if (rng.chance(0.28)) {
          const fx = px + T * (0.25 + rng.next() * 0.5);
          const fy = py + T * (0.35 + rng.next() * 0.4);
          gr.fillStyle(rng.chance(0.5) ? 0xffffff : 0xffc9de);
          for (let a = 0; a < 5; a++) gr.fillCircle(fx + Math.cos((a * Math.PI * 2) / 5) * T * 0.07, fy + Math.sin((a * Math.PI * 2) / 5) * T * 0.07, T * 0.06);
          gr.fillStyle(hex(theme.wallAccent)).fillCircle(fx, fy, T * 0.05);
        }
        break;
      case 'tree':
        gr.fillStyle(hex(theme.wallLight), 0.55).fillCircle(cx - T * 0.12, cy - T * 0.05, T * 0.16);
        gr.fillStyle(hex(theme.wallDark), 0.35).fillCircle(cx + T * 0.14, cy + T * 0.12, T * 0.14);
        if (rng.chance(0.12)) {
          gr.fillStyle(0xfa5252).fillCircle(cx + T * 0.1, cy - T * 0.12, T * 0.07);
          gr.fillStyle(0xffffff).fillCircle(cx + T * 0.08, cy - T * 0.14, T * 0.02);
        }
        break;
      case 'reed':
        gr.lineStyle(Math.max(2, T * 0.05), hex(theme.wallDark), 1);
        if (rng.chance(0.35)) {
          gr.lineBetween(cx, cy + T * 0.2, cx + T * 0.05, cy - T * 0.25);
          gr.fillStyle(0x8b5a2b).fillRoundedRect(cx, cy - T * 0.3, T * 0.1, T * 0.2, T * 0.05);
        }
        break;
      case 'rock':
        gr.lineStyle(Math.max(1.5, T * 0.035), hex(theme.wallDark), 0.6);
        if (rng.chance(0.4)) {
          gr.beginPath();
          gr.moveTo(cx - T * 0.15, cy - T * 0.05);
          gr.lineTo(cx, cy + T * 0.08);
          gr.lineTo(cx + T * 0.12, cy + T * 0.02);
          gr.strokePath();
        }
        if (topOpen && rng.chance(0.4)) gr.fillStyle(0xffffff, 0.95).fillTriangle(cx - T * 0.18, py + T * 0.22, cx, py + T * 0.06, cx + T * 0.18, py + T * 0.22);
        break;
      case 'brick': {
        gr.lineStyle(Math.max(1.5, T * 0.03), hex(theme.wallDark), 0.55);
        for (let r = 1; r < 3; r++) gr.lineBetween(px + T * 0.1, py + (r * T) / 3, px + T * 0.9, py + (r * T) / 3);
        gr.lineBetween(cx, py + T * 0.1, cx, py + T / 3);
        gr.lineBetween(cx - T * 0.2, py + T / 3, cx - T * 0.2, py + (2 * T) / 3);
        gr.lineBetween(cx + T * 0.2, py + T / 3, cx + T * 0.2, py + (2 * T) / 3);
        gr.lineBetween(cx, py + (2 * T) / 3, cx, py + T * 0.9);
        if (topOpen && rng.chance(0.15)) {
          gr.fillStyle(hex(theme.wallAccent)).fillTriangle(cx - T * 0.12, py + T * 0.1, cx + T * 0.12, py + T * 0.1, cx, py + T * 0.42);
        }
        break;
      }
      case 'crystal':
        if (rng.chance(0.3)) {
          const s = T * (0.12 + rng.next() * 0.08);
          gr.fillStyle(hex(theme.wallAccent), 0.9);
          gr.fillTriangle(cx, cy - s * 1.6, cx - s, cy, cx + s, cy);
          gr.fillTriangle(cx - s, cy, cx + s, cy, cx, cy + s * 0.8);
          gr.fillStyle(0xffffff, 0.7).fillTriangle(cx, cy - s * 1.4, cx - s * 0.4, cy - s * 0.2, cx, cy - s * 0.2);
        }
        break;
      case 'palm':
        gr.fillStyle(hex(theme.wallLight), 0.6).fillEllipse(cx - T * 0.1, cy - T * 0.08, T * 0.36, T * 0.2);
        if (rng.chance(0.15)) {
          gr.fillStyle(0x8b5a2b).fillCircle(cx + T * 0.05, cy + T * 0.08, T * 0.07);
          gr.fillStyle(0x8b5a2b).fillCircle(cx + T * 0.17, cy + T * 0.1, T * 0.07);
        }
        break;
      case 'snowtree':
        if (topOpen) gr.fillStyle(0xffffff).fillRoundedRect(px + inset, py + inset, T - inset * 2, T * 0.34, { tl: radius, tr: radius, bl: T * 0.12, br: T * 0.12 });
        gr.fillStyle(hex(theme.wallDark), 0.4).fillTriangle(cx - T * 0.16, cy + T * 0.22, cx, cy - T * 0.06, cx + T * 0.16, cy + T * 0.22);
        break;
      case 'cloudpuff':
        gr.fillStyle(0xffffff).fillCircle(cx - T * 0.16, cy, T * 0.24).fillCircle(cx + T * 0.16, cy + T * 0.02, T * 0.22).fillCircle(cx, cy - T * 0.12, T * 0.24);
        if (rng.chance(0.1)) gr.fillStyle(hex(theme.wallAccent)).fillCircle(cx + T * 0.12, cy - T * 0.12, T * 0.06);
        break;
      case 'gem':
        gr.fillStyle(0xffffff, 0.3).fillCircle(cx - T * 0.12, cy - T * 0.1, T * 0.1);
        if (rng.chance(0.25)) {
          const colors = [0xffd43b, 0x74c0fc, 0x69db7c, 0xb197fc];
          gr.fillStyle(rng.pick(colors)).fillCircle(cx + T * 0.1, cy + T * 0.08, T * 0.08);
        }
        break;
    }
  }

  // 7) Detalhes no chão (grama, conchinhas, neve...).
  g.forEach((x, y, t) => {
    if (t !== Tile.Floor || !rng.chance(0.12)) return;
    const px = pad + x * T + T * (0.2 + rng.next() * 0.6);
    const py = pad + y * T + T * (0.2 + rng.next() * 0.6);
    switch (theme.decor) {
      case 'flowers':
      case 'mushrooms':
        gr.lineStyle(Math.max(1.5, T * 0.03), hex(theme.wallLight), 0.9);
        gr.lineBetween(px, py, px - T * 0.05, py - T * 0.1);
        gr.lineBetween(px, py, px + T * 0.05, py - T * 0.1);
        break;
      case 'snow':
        gr.fillStyle(0xdbeafe).fillCircle(px, py, T * 0.05);
        break;
      case 'stars':
      case 'confetti':
      case 'glow':
        gr.fillStyle(hex(theme.wallAccent), 0.5).fillCircle(px, py, T * 0.035);
        break;
      default:
        gr.fillStyle(hex(theme.floorDot)).fillEllipse(px, py, T * 0.12, T * 0.07);
    }
  });

  const rt = scene.add.renderTexture(0, 0, fw, fh + shadow).setOrigin(0, 0);
  rt.draw(gr, 0, 0);
  gr.destroy();
  return { rt, pad, width: fw, height: fh + shadow };
}
