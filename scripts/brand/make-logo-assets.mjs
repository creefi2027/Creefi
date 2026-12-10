#!/usr/bin/env node
/**
 * Brand asset pipeline (no dependencies).
 *
 * Input : source/brand/creefi-mark-original-4096.png (founder-supplied mark, white background)
 * Output: apps/web/public/brand/creefi-mark-<size>.png (transparent background)
 *
 * The mark itself is NOT redrawn or recoloured (brand guidelines §01). Only the
 * white background is turned into transparency with a "colour to alpha" pass:
 * each pixel is treated as foreground blended over white, and the blend is
 * inverted — alpha = (255 - min(r,g,b)) / 255, colour un-premultiplied — so
 * anti-aliased edges keep their exact brand colour instead of a white fringe.
 *
 * Usage: node scripts/brand/make-logo-assets.mjs   (macOS: uses `sips` to resize)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const SRC = path.join(ROOT, 'source/brand/creefi-mark-original-4096.png');
const OUT = path.join(ROOT, 'apps/web/public/brand');
const SIZES = [32, 64, 180, 256, 512, 1024];

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function decodePng(file) {
  const buf = fs.readFileSync(file);
  let pos = 8;
  let width = 0, height = 0, colorType = 0, bitDepth = 0, interlace = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`unsupported PNG (depth ${bitDepth}, colour ${colorType}, interlace ${interlace})`);
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const px = Buffer.alloc(width * height * bpp);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 0xff;
    }
    cur.copy(px, y * stride);
    prev = cur;
  }
  return { width, height, bpp, px };
}

function encodeRgba(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function whiteToAlpha({ width, height, bpp, px }) {
  const out = Buffer.alloc(width * height * 4);
  for (let i = 0, o = 0; i < px.length; i += bpp, o += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    const srcA = bpp === 4 ? px[i + 3] / 255 : 1;
    // Near-white noise in the scan becomes fully transparent.
    const m = Math.min(r, g, b);
    let a = (255 - m) / 255;
    if (a < 0.03) a = 0;
    if (a === 0) continue;
    const un = (c) => Math.max(0, Math.min(255, Math.round((c - (1 - a) * 255) / a)));
    out[o] = un(r);
    out[o + 1] = un(g);
    out[o + 2] = un(b);
    out[o + 3] = Math.round(a * srcA * 255);
  }
  return out;
}

fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'creefi-logo-'));
for (const size of SIZES) {
  const resized = path.join(tmp, `r-${size}.png`);
  execFileSync('sips', ['-s', 'format', 'png', '-z', String(size), String(size), SRC, '--out', resized], {
    stdio: 'ignore',
  });
  const img = decodePng(resized);
  const png = encodeRgba(img.width, img.height, whiteToAlpha(img));
  fs.writeFileSync(path.join(OUT, `creefi-mark-${size}.png`), png);
  console.log(`creefi-mark-${size}.png  ${img.width}x${img.height}  ${(png.length / 1024).toFixed(1)} KB`);
}
fs.rmSync(tmp, { recursive: true, force: true });
