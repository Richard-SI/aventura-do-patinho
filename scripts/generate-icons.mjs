// Gera os ícones do PWA a partir do SVG original do patinho.
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { duckSvg } = await server.ssrLoadModule('/src/assets/characters/duck.ts');
const { SKINS } = await server.ssrLoadModule('/src/services/shop.ts');
await server.close();

const duck = duckSvg(SKINS[0], 'happy', 128).replace(/<svg[^>]*>/, '').replace('</svg>', '');
const icon = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DD3FC"/><stop offset="1" stop-color="#BAE6FD"/></linearGradient></defs>
  <rect width="512" height="512" rx="${pad ? 0 : 112}" fill="url(#g)"/>
  <path d="M0 400 Q130 330 256 380 T512 370 V512 H0Z" fill="#86D46B"/>
  <circle cx="420" cy="92" r="46" fill="#FFE066"/>
  <g transform="translate(${pad ? 116 : 76} ${pad ? 96 : 56}) scale(${pad ? 2.2 : 2.8})"><g transform="translate(0 16)">${duck}</g></g>
</svg>`;
mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon.svg', icon(false));
await sharp(Buffer.from(icon(false))).resize(192, 192).png().toFile('public/icons/icon-192.png');
await sharp(Buffer.from(icon(false))).resize(512, 512).png().toFile('public/icons/icon-512.png');
await sharp(Buffer.from(icon(true))).resize(512, 512).png().toFile('public/icons/icon-maskable-512.png');
await sharp(Buffer.from(icon(true))).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png');
console.log('ícones gerados');
