// Renders the toolbar icons to PNG with no image libraries: a dark rounded
// square holding a hue ring. Run once; the PNGs are committed.
import { deflateSync } from "node:zlib";
import { mkdir, writeFile } from "node:fs/promises";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};

function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const hsl = (h, s, l) => {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
};

// Sample a point in unit space; returns [r, g, b, a] in 0..1.
function sample(x, y) {
  const r = 0.22;
  const dx = Math.max(Math.abs(x - 0.5) - (0.5 - r), 0);
  const dy = Math.max(Math.abs(y - 0.5) - (0.5 - r), 0);
  if (Math.hypot(dx, dy) > r) return [0, 0, 0, 0];

  const d = Math.hypot(x - 0.5, y - 0.5);
  if (d > 0.2 && d < 0.32) {
    const angle = (Math.atan2(y - 0.5, x - 0.5) * 180) / Math.PI + 180;
    return [...hsl(angle, 0.85, 0.6), 1];
  }
  if (d <= 0.2) return [0.95, 0.95, 0.94, 1];
  return [0.08, 0.08, 0.08, 1];
}

function render(size) {
  const ss = 4;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < ss; j++) {
        for (let i = 0; i < ss; i++) {
          const [pr, pg, pb, pa] = sample((x + (i + 0.5) / ss) / size, (y + (j + 0.5) / ss) / size);
          r += pr * pa;
          g += pg * pa;
          b += pb * pa;
          a += pa;
        }
      }
      const o = (y * size + x) * 4;
      buf[o] = a ? Math.round((r / a) * 255) : 0;
      buf[o + 1] = a ? Math.round((g / a) * 255) : 0;
      buf[o + 2] = a ? Math.round((b / a) * 255) : 0;
      buf[o + 3] = Math.round((a / (ss * ss)) * 255);
    }
  }
  return png(size, buf);
}

await mkdir("src/icons", { recursive: true });
for (const size of [16, 32, 48, 128, 512]) await writeFile(`src/icons/${size}.png`, render(size));
