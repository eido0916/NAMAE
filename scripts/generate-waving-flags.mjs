import { readFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const root = resolve(import.meta.dirname, '..');
const countries = JSON.parse(readFileSync(join(root, 'src/data/countries.json'), 'utf8'));
const bespoke = new Set(['JP', 'US', 'GB', 'FR', 'KR', 'DE']);
const destination = join(root, 'public/card-art');
mkdirSync(destination, { recursive: true });

const width = 1000;
const height = 650;
const size = width * height * 4;

function flagSvg(code) {
  return readFileSync(join(root, 'public/flags', `${code}.svg`), 'utf8')
    .replace(/<svg[^>]*>/u, '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="650" viewBox="3 5 30 26" preserveAspectRatio="none">');
}

function sample(source, x, y, channel) {
  const clippedX = Math.max(0, Math.min(width - 1, x));
  const clippedY = Math.max(0, Math.min(height - 1, y));
  const left = Math.floor(clippedX), top = Math.floor(clippedY);
  const right = Math.min(width - 1, left + 1), bottom = Math.min(height - 1, top + 1);
  const dx = clippedX - left, dy = clippedY - top;
  const a = source[(top * width + left) * 4 + channel];
  const b = source[(top * width + right) * 4 + channel];
  const c = source[(bottom * width + left) * 4 + channel];
  const d = source[(bottom * width + right) * 4 + channel];
  return (a * (1 - dx) + b * dx) * (1 - dy) + (c * (1 - dx) + d * dx) * dy;
}

async function generate(code) {
  const { data: source } = await sharp(Buffer.from(flagSvg(code))).raw().toBuffer({ resolveWithObject: true });
  const pixels = Buffer.alloc(size);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const ripple = 20 * Math.sin(x / 150 + y / 300) + 6 * Math.sin(x / 62 - y / 170);
      const clothY = Math.max(20, Math.min(height - 20, y + ripple));
      const clothX = x + 4 * Math.sin(y / 110 + x / 260);
      const phase = clothY / 39;
      const broad = Math.cos(phase - .7);
      const fine = Math.cos(clothY / 33 + x / 280);
      const light = Math.max(.18, .72 + .51 * broad + .11 * fine);
      const glint = Math.max(0, broad) ** 9 * .22;
      const fabricGrain = ((x * 17 + y * 31) % 13 - 6) * .0015;
      const bottom = 570 + 24 * Math.sin(x / 142 + 1.2);
      const lowerFade = Math.max(0, Math.min(1, (bottom - y) / 190));
      const edge = Math.max(0, Math.min(1, y / 30));
      const rightFade = 1 - .52 * Math.max(0, Math.min(1, (x - width * .58) / (width * .36)));
      const alpha = .95 * lowerFade * edge * rightFade;
      for (let channel = 0; channel < 3; channel++) {
        const color = sample(source, clothX, clothY, channel);
        const muted = color * .87 + (channel === 2 ? 5 : 0);
        pixels[i + channel] = Math.max(0, Math.min(255, muted * (light + fabricGrain) + 255 * glint));
      }
      pixels[i + 3] = Math.round(sample(source, clothX, clothY, 3) * alpha);
    }
  }
  await sharp(pixels, { raw: { width, height, channels: 4 } })
    .webp({ quality: 82, effort: 2 })
    .toFile(join(destination, `${code.toLowerCase()}.webp`));
}

const requested = new Set(process.argv.slice(2).map(code => code.toUpperCase()));
const selected = countries.filter(country => country.enabled && !bespoke.has(country.code) && (!requested.size || requested.has(country.code)));
for (const country of selected) {
  await generate(country.code);
}
console.log(`Generated ${selected.length} waving flags.`);
