import { distance, type RGB } from "./color";

// Dominant colors: bucket pixels at 5 bits per channel, then keep the most
// frequent buckets that are visibly distinct from each other.
export function dominant(data: Uint8ClampedArray, count = 8, step = 4): RGB[] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4 * step) {
    if (data[i + 3] < 128) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const e = buckets.get(key);
    if (e) {
      e.n++;
      e.r += r;
      e.g += g;
      e.b += b;
    } else buckets.set(key, { n: 1, r, g, b });
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
  const out: RGB[] = [];
  for (const e of sorted) {
    const c = { r: Math.round(e.r / e.n), g: Math.round(e.g / e.n), b: Math.round(e.b / e.n) };
    if (out.every((o) => distance(o, c) > 0.08)) out.push(c);
    if (out.length === count) break;
  }
  return out;
}
