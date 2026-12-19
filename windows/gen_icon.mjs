import fs from 'node:fs';
import zlib from 'node:zlib';

const outIcoPath = '/home/antigravity/solaris-viper/windows/solaris_viper.ico';

function createCanvasRGBA(size) {
  return new Uint8Array(size * size * 4);
}

function blendPixel(buf, size, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  if (a >= 255) {
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = 255;
    return;
  }
  const srcA = a / 255;
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0.0001) return;
  buf[idx] = Math.round((r * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function fillPolySS(buf, size, polyNorm, colorFn) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hits = 0;
      for (let sy = 0; sy < 4; sy++) {
        for (let sx = 0; sx < 4; sx++) {
          const u = ((x + (sx + 0.5) / 4) / size) * 2 - 1;
          const v = ((y + (sy + 0.5) / 4) / size) * 2 - 1;
          if (pointInPoly(u, v, polyNorm)) hits++;
        }
      }
      if (hits > 0) {
        const u = ((x + 0.5) / size) * 2 - 1;
        const v = ((y + 0.5) / size) * 2 - 1;
        const [r, g, b, a = 255] = colorFn(u, v);
        blendPixel(buf, size, x, y, r, g, b, Math.round((a * hits) / 16));
      }
    }
  }
}

function renderSolarisViperEmblem(size) {
  const buf = createCanvasRGBA(size);

  // Hexagonal dark metallic emblem badge
  const hexOuter = [];
  const hexInner = [];
  for (let k = 0; k < 6; k++) {
    const ang = (Math.PI / 3) * k;
    hexOuter.push([Math.cos(ang) * 0.94, Math.sin(ang) * 0.94]);
    hexInner.push([Math.cos(ang) * 0.84, Math.sin(ang) * 0.84]);
  }
  fillPolySS(buf, size, hexOuter, (u, v) => {
    const shade = 1 - (u * 0.18 + v * 0.28);
    return [
      Math.max(40, Math.min(255, Math.round(217 * shade))),
      Math.max(30, Math.min(255, Math.round(132 * shade))),
      Math.max(10, Math.min(255, Math.round(24 * shade))),
      255
    ];
  });
  fillPolySS(buf, size, hexInner, (u, v) => {
    const radial = Math.max(0, 1 - Math.hypot(u - 0.1, v) * 0.95);
    return [
      Math.round(8 + radial * 14),
      Math.round(14 + radial * 32),
      Math.round(32 + radial * 58),
      255
    ];
  });

  // Glowing blue vernier plasma exhaust cone pointing left
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1;
      const v = ((y + 0.5) / size) * 2 - 1;
      const d = Math.hypot((u + 0.42) * 1.1, v * 2.2);
      if (d < 0.55) {
        const g = Math.pow(1 - d / 0.55, 1.8);
        blendPixel(buf, size, x, y, Math.round(56 + g * 190), Math.round(189 + g * 66), 255, Math.round(g * 220));
      }
    }
  }

  // Twin-Prong Solaris Viper IV Starfighter silhouette facing right
  const hullPoly = [
    [0.72, -0.11], [0.34, -0.15], [0.22, -0.19], [-0.14, -0.48],
    [-0.44, -0.40], [-0.52, -0.28], [-0.36, -0.09], [-0.52, 0.28],
    [-0.44, 0.40], [-0.14, 0.48], [0.22, 0.19], [0.34, 0.15],
    [0.72, 0.11], [0.36, 0.045], [0.36, -0.045]
  ];
  fillPolySS(buf, size, hullPoly, (u, v) => {
    const shade = 0.88 - v * 0.48;
    const base = Math.max(95, Math.min(255, Math.round(232 * shade)));
    return [base, Math.min(255, base + 4), Math.min(255, base + 12), 255];
  });

  // Iconic Cobalt Squadron Stripes
  const stripeTop = [[0.56, -0.075], [-0.34, -0.22], [-0.34, -0.08], [0.56, -0.035]];
  const stripeBot = [[0.56, 0.075], [-0.34, 0.22], [-0.34, 0.08], [0.56, 0.035]];
  fillPolySS(buf, size, stripeTop, () => [29, 98, 224, 255]);
  fillPolySS(buf, size, stripeBot, () => [29, 98, 224, 255]);

  // Sapphire Canopy Dome
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1;
      const v = ((y + 0.5) / size) * 2 - 1;
      const e = ((u - 0.05) / 0.22) ** 2 + (v / 0.115) ** 2;
      if (e <= 1.0) {
        const hi = v < -0.02 ? 235 : 65;
        blendPixel(buf, size, x, y, Math.min(255, hi), Math.min(255, 175 + hi * 0.3), 255, 255);
      }
      // Subtle gold laser line accent inside prongs
      if (u >= 0.34 && u <= 0.66 && Math.abs(v) < 0.025) {
        blendPixel(buf, size, x, y, 56, 220, 255, 255);
      }
      // Gold emblem rim highlight line on outer hex edges
      for (let k = 0; k < 6; k++) {
        const p0 = hexOuter[k];
        const p1 = hexOuter[(k + 1) % 6];
        if (distToSeg(u, v, p0[0], p0[1], p1[0], p1[1]) < 0.028) {
          blendPixel(buf, size, x, y, 253, 224, 71, 210);
        }
      }
    }
  }

  return buf;
}

function encodePNG(size, rgba) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const makeChunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 4, 'ascii');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rawRows = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowOff = y * (1 + size * 4);
    rawRows[rowOff] = 0; // filter none
    const srcStart = y * size * 4;
    Buffer.from(rgba.buffer, rgba.byteOffset + srcStart, size * 4).copy(rawRows, rowOff + 1);
  }
  const idat = zlib.deflateSync(rawRows, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', idat), makeChunk('IEND', Buffer.alloc(0))]);
}

function encodeBMPDIB(size, rgba) {
  const andStride = Math.ceil(size / 32) * 4;
  const andSize = andStride * size;
  const xorSize = size * size * 4;
  const buf = Buffer.alloc(40 + xorSize + andSize);
  // BITMAPINFOHEADER
  buf.writeUInt32LE(40, 0);
  buf.writeInt32LE(size, 4);
  buf.writeInt32LE(size * 2, 8);
  buf.writeUInt16LE(1, 12);
  buf.writeUInt16LE(32, 14);
  buf.writeUInt32LE(0, 16); // BI_RGB
  buf.writeUInt32LE(xorSize + andSize, 20);

  // Bottom-up 32bpp BGRA
  for (let y = 0; y < size; y++) {
    const srcY = size - 1 - y;
    for (let x = 0; x < size; x++) {
      const si = (srcY * size + x) * 4;
      const di = 40 + (y * size + x) * 4;
      buf[di] = rgba[si + 2];     // B
      buf[di + 1] = rgba[si + 1]; // G
      buf[di + 2] = rgba[si];     // R
      buf[di + 3] = rgba[si + 3]; // A
    }
    // 1bpp AND mask (1 bit = transparent when alpha < 128)
    for (let x = 0; x < size; x++) {
      const si = (srcY * size + x) * 4;
      if (rgba[si + 3] < 128) {
        const byteIdx = 40 + xorSize + y * andStride + (x >> 3);
        buf[byteIdx] |= 0x80 >> (x & 7);
      }
    }
  }
  return buf;
}

const specs = [
  { size: 16, png: false },
  { size: 32, png: false },
  { size: 48, png: false },
  { size: 256, png: true }
];

const payloads = specs.map((sp) => {
  const rgba = renderSolarisViperEmblem(sp.size);
  const data = sp.png ? encodePNG(sp.size, rgba) : encodeBMPDIB(sp.size, rgba);
  return { size: sp.size, data };
});

const headerSize = 6 + payloads.length * 16;
const totalSize = headerSize + payloads.reduce((acc, p) => acc + p.data.length, 0);
const ico = Buffer.alloc(totalSize);
ico.writeUInt16LE(0, 0); // Reserved
ico.writeUInt16LE(1, 2); // Type: ICO
ico.writeUInt16LE(payloads.length, 4);

let offset = headerSize;
payloads.forEach((p, idx) => {
  const entryOff = 6 + idx * 16;
  ico[entryOff] = p.size >= 256 ? 0 : p.size;
  ico[entryOff + 1] = p.size >= 256 ? 0 : p.size;
  ico[entryOff + 2] = 0;
  ico[entryOff + 3] = 0;
  ico.writeUInt16LE(1, entryOff + 4);
  ico.writeUInt16LE(32, entryOff + 6);
  ico.writeUInt32LE(p.data.length, entryOff + 8);
  ico.writeUInt32LE(offset, entryOff + 12);
  p.data.copy(ico, offset);
  offset += p.data.length;
});

fs.writeFileSync(outIcoPath, ico);
console.log(`Generated multi-res Windows icon (${payloads.map((p) => `${p.size}x${p.size}`).join(', ')}, ${ico.length} bytes).`);

// Also generate opaque-background PNG icons for iPhone (apple-touch-icon) & PWA manifest
function compositeOnDarkSpace(size, fgRgba) {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ny = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const nx = x / (size - 1);
      const radial = Math.max(0, 1 - Math.hypot(nx - 0.5, ny - 0.45) * 1.45);
      const bgR = Math.round(2 + radial * 14);
      const bgG = Math.round(6 + radial * 24);
      const bgB = Math.round(23 + radial * 46);
      const i = (y * size + x) * 4;
      const a = fgRgba[i + 3] / 255;
      out[i] = Math.round(fgRgba[i] * a + bgR * (1 - a));
      out[i + 1] = Math.round(fgRgba[i + 1] * a + bgG * (1 - a));
      out[i + 2] = Math.round(fgRgba[i + 2] * a + bgB * (1 - a));
      out[i + 3] = 255;
    }
  }
  return out;
}

const pwaIconDir = '/home/antigravity/solaris-viper/icons';
fs.mkdirSync(pwaIconDir, { recursive: true });
const pwaSpecs = [
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 }
];
for (const sp of pwaSpecs) {
  const fg = renderSolarisViperEmblem(sp.size);
  const bgComp = compositeOnDarkSpace(sp.size, fg);
  const pngBuf = encodePNG(sp.size, bgComp);
  fs.writeFileSync(`${pwaIconDir}/${sp.file}`, pngBuf);
}
console.log(`Generated iOS/PWA icons (${pwaSpecs.map((s) => `${s.file} ${s.size}x${s.size}`).join(', ')}).`);

