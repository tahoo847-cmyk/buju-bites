// Downloads source photography (Unsplash License — free for commercial use)
// and generates responsive AVIF + WebP variants into public/img.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const list = JSON.parse(await fs.readFile(path.join(root, 'scripts/images.json'), 'utf8'));
const srcDir = path.join(root, 'assets-src');
const outDir = path.join(root, 'public/img');
await fs.mkdir(srcDir, { recursive: true });
await fs.mkdir(outDir, { recursive: true });

for (const img of list) {
  const src = path.join(srcDir, `${img.name}.jpg`);
  try { await fs.access(src); } catch {
    const max = Math.max(...img.widths);
    const url = `https://images.unsplash.com/photo-${img.id}?w=${max}&q=90&fm=jpg`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${img.name}: HTTP ${res.status}`);
    await fs.writeFile(src, Buffer.from(await res.arrayBuffer()));
  }
  const meta = await sharp(src).metadata();
  for (const w of img.widths) {
    const base = path.join(outDir, `${img.name}-${w}`);
    try { await fs.access(`${base}.webp`); await fs.access(`${base}.avif`); continue; } catch {} // already generated
    const pipe = () => sharp(src).resize({ width: Math.min(w, meta.width) });
    await pipe().avif({ quality: 52, effort: 5 }).toFile(`${base}.avif`);
    await pipe().webp({ quality: 78 }).toFile(`${base}.webp`);
  }
  console.log(`${img.name}: ${meta.width}x${meta.height} -> ${img.widths.join(', ')}`);
}

const ogPath = path.join(root, 'public/og-image.jpg');
let ogExists = true; try { await fs.access(ogPath); } catch { ogExists = false; }
if (!ogExists) {
// Social sharing card (1200x630): hero photo + the original logo, unmodified, scaled.
const og = await sharp(path.join(srcDir, 'hero-burger.jpg')).resize(1200, 630, { fit: 'cover' }).toBuffer();
const logo = await sharp(path.join(root, 'public/brand/bujubites-logo-white.png')).resize({ width: 340 }).toBuffer();
await sharp(og)
  .composite([
    { input: Buffer.from('<svg width="1200" height="630"><defs><linearGradient id="g"><stop offset="0" stop-color="#23352B" stop-opacity=".95"/><stop offset=".55" stop-color="#23352B" stop-opacity=".2"/><stop offset="1" stop-color="#23352B" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>') },
    { input: logo, left: 80, top: 174 },
  ])
  .jpeg({ quality: 84 })
  .toFile(path.join(root, 'public/og-image.jpg'));
console.log('og-image.jpg done');
}
