import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPNG(width, height, drawFn) {
  // RGBA buffer: 1 filter byte per line + width * 4 bytes
  const lineLength = 1 + width * 4;
  const rawData = Buffer.alloc(height * lineLength);

  for (let y = 0; y < height; y++) {
    const lineOffset = y * lineLength;
    rawData[lineOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const pixelOffset = lineOffset + 1 + x * 4;
      const [r, g, b, a] = drawFn(x, y, width, height);
      rawData[pixelOffset] = r;
      rawData[pixelOffset + 1] = g;
      rawData[pixelOffset + 2] = b;
      rawData[pixelOffset + 3] = a;
    }
  }

  const deflated = zlib.deflateSync(rawData);

  // CRC32 helper
  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    crcTable[n] = c;
  }
  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const combined = Buffer.concat([typeBuf, data]);
    crcBuf.writeUInt32BE(crc32(combined), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  // PNG Header
  const header = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth
  ihdrData[9] = 6; // Color type RGBA
  ihdrData[10] = 0; // Compression
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace
  const ihdr = makeChunk('IHDR', ihdrData);

  // IDAT
  const idat = makeChunk('IDAT', deflated);

  // IEND
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([header, ihdr, idat, iend]);
}

// Icon drawer: Modern dark violet/cyan shield
function drawIcon(x, y, w, h) {
  const nx = (x / w) * 2 - 1; // -1 to 1
  const ny = (y / h) * 2 - 1; // -1 to 1

  // Rounded rectangle background
  const cornerR = 0.35;
  const dx = Math.max(Math.abs(nx) - (1 - cornerR), 0);
  const dy = Math.max(Math.abs(ny) - (1 - cornerR), 0);
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > cornerR) {
    return [0, 0, 0, 0]; // Transparent outside
  }

  // Gradient background from indigo-600 (79, 70, 229) to slate-900 (15, 23, 42)
  const grad = (ny + 1) / 2;
  let r = Math.round(79 * (1 - grad) + 15 * grad);
  let g = Math.round(70 * (1 - grad) + 23 * grad);
  let b = Math.round(229 * (1 - grad) + 42 * grad);

  // Shield drawing
  const shieldWidth = 0.55;
  const shieldTop = -0.55;
  const shieldBottom = 0.65;

  let inShield = false;
  if (ny >= shieldTop && ny <= shieldBottom) {
    let allowedX = shieldWidth;
    if (ny > 0) {
      // Tapers toward bottom
      const progress = ny / shieldBottom;
      allowedX = shieldWidth * (1 - 0.7 * progress * progress);
    }
    if (Math.abs(nx) <= allowedX) {
      inShield = true;
    }
  }

  if (inShield) {
    // Shield fill: Cyan & Violet glow
    r = Math.round(r * 0.4 + 99 * 0.6);
    g = Math.round(g * 0.4 + 102 * 0.6);
    b = 255;

    // Keyhole in center
    const keyholeDist = Math.sqrt(nx * nx + (ny + 0.05) * (ny + 0.05));
    if (keyholeDist < 0.16) {
      return [11, 15, 23, 255]; // Dark keyhole
    }
    if (Math.abs(nx) < 0.08 && ny >= -0.05 && ny <= 0.3) {
      return [11, 15, 23, 255]; // Keyhole slit
    }
  }

  return [r, g, b, 255];
}

const outDir = path.resolve('public/icons');
fs.mkdirSync(outDir, { recursive: true });

[16, 48, 128].forEach((size) => {
  const buf = createPNG(size, size, drawIcon);
  fs.writeFileSync(path.join(outDir, `icon${size}.png`), buf);
  console.log(`Generated icon${size}.png`);
});
