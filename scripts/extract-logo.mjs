// Separates the white Buju Bites artwork from the gradient square of the supplied
// logo file. The artwork pixels are not redrawn: each pixel's white coverage (alpha)
// is solved from the original pixel against the fitted background gradient.
import sharp from 'sharp';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'public/brand/bujubites-logo.png');
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;

// Least-squares fit of background blue: b = c0 + c1*x + c2*y + c3*x*y (normalized coords)
let A = Array.from({ length: 4 }, () => [0, 0, 0, 0]), v = [0, 0, 0, 0];
for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
  const i = (y * W + x) * 3, r = data[i], b = data[i + 2];
  if (r >= 250 && b < 85) {
    const f = [1, x / W, y / H, (x / W) * (y / H)];
    for (let p = 0; p < 4; p++) { v[p] += f[p] * b; for (let q = 0; q < 4; q++) A[p][q] += f[p] * f[q]; }
  }
}
for (let p = 0; p < 4; p++) { // Gaussian elimination
  for (let q = p + 1; q < 4; q++) { const m = A[q][p] / A[p][p]; for (let k = p; k < 4; k++) A[q][k] -= m * A[p][k]; v[q] -= m * v[p]; }
}
const c = [0, 0, 0, 0];
for (let p = 3; p >= 0; p--) { let s = v[p]; for (let k = p + 1; k < 4; k++) s -= A[p][k] * c[k]; c[p] = s / A[p][p]; }

const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 3, o = (y * W + x) * 4;
  const bb = c[0] + c[1] * x / W + c[2] * y / H + c[3] * (x / W) * (y / H);
  const shade = Math.min(1, data[i] / 255);          // drop-shadow darkening (background red is ~255)
  let a = (data[i + 2] - shade * bb) / (255 - shade * bb);
  a = Math.max(0, Math.min(1, (a - 0.04) / 0.96));     // ignore faint background noise
  out[o] = out[o + 1] = out[o + 2] = 255;
  out[o + 3] = Math.round(a * 255);
}
const img = sharp(out, { raw: { width: W, height: H, channels: 4 } });
const trimmed = await img.png().toBuffer();
const t = await sharp(trimmed).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
await sharp(t.data).extend({ top: 8, bottom: 8, left: 8, right: 8, background: { r: 255, g: 255, b: 255, alpha: 0 } })
  .png({ compressionLevel: 9 }).toFile(path.join(root, 'public/brand/bujubites-logo-white.png'));
const m = await sharp(path.join(root, 'public/brand/bujubites-logo-white.png')).metadata();
console.log('fit', c.map((n) => n.toFixed(1)).join(' '), '->', m.width + 'x' + m.height);
