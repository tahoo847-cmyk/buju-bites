import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/**
 * <bb-pic name="burger" sizes="40vw" alt="…" class="…" eager></bb-pic>
 * expands at dev/build time into a responsive <picture> (AVIF + WebP) with
 * intrinsic width/height so the browser can reserve space (no layout shift).
 */
function responsivePictures() {
  const list = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'scripts/images.json'), 'utf8'));
  const byName = Object.fromEntries(list.map((i) => [i.name, i]));
  const dims = {};

  async function getDims(name) {
    if (!dims[name]) {
      const w = Math.max(...byName[name].widths);
      const meta = await sharp(path.join(import.meta.dirname, `public/img/${name}-${w}.webp`)).metadata();
      dims[name] = { width: meta.width, height: meta.height };
    }
    return dims[name];
  }

  return {
    name: 'bb-responsive-pictures',
    async transformIndexHtml(html) {
      const tags = [...html.matchAll(/<bb-pic\s+([^>]*?)><\/bb-pic>/g)];
      for (const [tag, attrString] of tags) {
        const attrs = {};
        for (const [, key, value] of attrString.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) attrs[key] = value ?? true;
        const { name, sizes = '100vw', class: cls, eager, ...rest } = attrs;
        const img = byName[name];
        if (!img) throw new Error(`bb-pic: unknown image "${name}"`);
        const { width, height } = await getDims(name);
        const set = (ext) => img.widths.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(', ');
        const fallbackW = img.widths[Math.min(1, img.widths.length - 1)];
        const extra = Object.entries(rest)
          .map(([k, v]) => (v === true ? k : `${k}="${v}"`))
          .join(' ');
        const loading = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
        const picture =
          `<picture${cls ? ` class="${cls}"` : ''}>` +
          `<source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">` +
          `<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
          `<img src="/img/${name}-${fallbackW}.webp" width="${width}" height="${height}" ${loading} decoding="async" ${extra}>` +
          `</picture>`;
        html = html.replace(tag, picture);
      }
      return html;
    },
  };
}

export default defineConfig({
  plugins: [responsivePictures()],
  server: { port: 5190, strictPort: true },
  build: { assetsInlineLimit: 0 },
});
