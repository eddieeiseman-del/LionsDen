import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import sharp from 'sharp';
import { lion, backpack, glasses, books, gradcap, column, paw } from './pixel-art.mjs';
import { SITE } from '../src/config.mjs';

await mkdir('public/assets', { recursive: true });
const mascot = lion('cub');
const sprites = {
  'lion': mascot, 'lion-gold': lion('gold'), 'lion-snow': lion('snow'),
  'backpack': backpack(), 'glasses': glasses(), 'books': books(), 'gradcap': gradcap(), 'column': column(), 'paw': paw(),
};
for (const [name, svg] of Object.entries(sprites)) await writeFile(`public/assets/${name}.svg`, svg);
await copyFile('node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2', 'public/assets/vt323-latin-400-normal.woff2');
await copyFile('node_modules/@fontsource/vt323/LICENSE', 'public/assets/VT323-LICENSE.txt');

for (const [size, name] of [[32, 'favicon.png'], [180, 'apple-touch-icon.png'], [256, 'icon.png']]) {
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size / 6}" fill="#0b2350"/></svg>`);
  const icon = await sharp(Buffer.from(mascot)).resize(Math.floor(size * .86), Math.floor(size * .86), { kernel: 'nearest' }).png().toBuffer();
  await sharp(bg).composite([{ input: icon, gravity: 'centre' }]).png().toFile('public/assets/' + name);
}

// Share image: sky, a generic campus skyline, and the dig below.
const name = SITE.name.toUpperCase().replace(/'/g, '&#39;');
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#5f9fe0"/><stop offset="1" stop-color="#cfe4fb"/></linearGradient><linearGradient id="dirt" x2="0" y2="1"><stop stop-color="#3a2a1f"/><stop offset=".35" stop-color="#1e3159"/><stop offset="1" stop-color="#041433"/></linearGradient></defs>
<rect width="1200" height="630" fill="#041433"/><path fill="url(#sky)" d="M0 0h1200v330H0z"/>
<path fill="#8db3df" d="M0 300 L180 240 L330 205 L470 190 L560 205 L700 250 L860 270 L1200 255 V330 H0z"/>
<g fill="#e9eff9"><rect x="120" y="250" width="150" height="80"/><rect x="175" y="196" width="40" height="60"/><path d="M168 196h54l-27-26z"/><rect x="880" y="262" width="230" height="68"/><path d="M870 262h250l-20-26H890z" fill="#c9d8ee"/></g>
<g fill="#b9cbe6"><rect x="136" y="262" width="10" height="68"/><rect x="160" y="262" width="10" height="68"/><rect x="220" y="262" width="10" height="68"/><rect x="244" y="262" width="10" height="68"/></g>
<rect y="326" width="1200" height="12" fill="#3f7d3a"/><path fill="url(#dirt)" d="M0 338h1200v292H0z"/>
<text x="598" y="166" text-anchor="middle" font-family="monospace" font-size="96" font-weight="bold" letter-spacing="6" fill="#041433" opacity=".35">${name}</text>
<text x="600" y="160" text-anchor="middle" font-family="monospace" font-size="96" font-weight="bold" letter-spacing="6" fill="#ffffff">${name}</text>
<text x="600" y="214" text-anchor="middle" font-family="monospace" font-size="26" letter-spacing="8" fill="#0b2350">${SITE.tagline}</text>
<text x="600" y="420" text-anchor="middle" font-family="monospace" font-size="28" fill="#e9f1ff">Daily Penn State trivia · 7 prompts · 25 seconds</text>
<rect x="330" y="470" width="540" height="70" fill="#0b2350" stroke="#9fc4f0" stroke-width="3"/><text x="600" y="515" text-anchor="middle" font-family="monospace" font-size="28" letter-spacing="5" fill="#ffffff">▼ START DIGGING ▼</text>
<text x="600" y="600" text-anchor="middle" font-family="monospace" font-size="16" letter-spacing="2" fill="#7f9cc8">Unofficial fan game · not affiliated with Penn State</text></svg>`;
await sharp(Buffer.from(og)).png().toFile('public/assets/og.png');
console.log(`Built ${Object.keys(sprites).length} pixel sprites, icons, font and share image.`);
