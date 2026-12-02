export type RGB = { r: number; g: number; b: number };
export type Format = "hex" | "rgb" | "hsl" | "oklch";
export const FORMATS: Format[] = ["hex", "rgb", "hsl", "oklch"];

const round = (n: number, d = 0) => {
  const p = 10 ** d;
  return Math.round(n * p) / p;
};

export function toHex({ r, g, b }: RGB): string {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function fromHex(hex: string): RGB {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function toHsl({ r, g, b }: RGB) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === R) h = ((G - B) / d) % 6;
    else if (max === G) h = (B - R) / d + 2;
    else h = (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
}

const linear = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

export function toOklab({ r, g, b }: RGB) {
  const [R, G, B] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

export function toOklch(rgb: RGB) {
  const { L, a, b } = toOklab(rgb);
  const c = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L * 100, c, h: c < 0.0005 ? 0 : h };
}

export function format(rgb: RGB, f: Format): string {
  switch (f) {
    case "hex":
      return toHex(rgb);
    case "rgb":
      return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
    case "hsl": {
      const { h, s, l } = toHsl(rgb);
      return `hsl(${round(h)}, ${round(s)}%, ${round(l)}%)`;
    }
    case "oklch": {
      const { l, c, h } = toOklch(rgb);
      return `oklch(${round(l, 1)}% ${round(c, 3)} ${round(h, 1)})`;
    }
  }
}

// WCAG 2.x relative luminance and contrast.
export function luminance(rgb: RGB): number {
  return 0.2126 * linear(rgb.r) + 0.7152 * linear(rgb.g) + 0.0722 * linear(rgb.b);
}

export function contrast(a: RGB, b: RGB): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

export function grade(ratio: number): string {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}

export const isLight = (rgb: RGB) => luminance(rgb) > 0.4;

export function distance(a: RGB, b: RGB): number {
  const p = toOklab(a);
  const q = toOklab(b);
  return Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
}

// OKLCH (L 0..1) back to sRGB. Returns null when outside the sRGB gamut.
export function fromOklch(L: number, C: number, H: number): RGB | null {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  if (lin.some((v) => v < -0.0005 || v > 1.0005)) return null;
  const [r, g, bl] = lin.map((v) => {
    v = Math.min(1, Math.max(0, v));
    return Math.round((v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255);
  });
  return { r, g, b: bl };
}

// Largest in-gamut color at this lightness and hue, up to the requested chroma.
export function clampChroma(L: number, C: number, H: number): RGB {
  let lo = 0;
  let hi = C;
  let best = fromOklch(L, 0, H)!;
  const direct = fromOklch(L, C, H);
  if (direct) return direct;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const c = fromOklch(L, mid, H);
    if (c) [best, lo] = [c, mid];
    else hi = mid;
  }
  return best;
}

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHTNESS = [0.975, 0.94, 0.885, 0.81, 0.72, 0.635, 0.55, 0.47, 0.395, 0.32, 0.245];

// A 50–950 ramp in OKLCH. The input color is kept exactly at its closest step;
// the rest follow its hue, with chroma easing off toward the light and dark ends.
export function scale(base: RGB): { step: number; hex: string }[] {
  const { l, c, h } = toOklch(base);
  const L0 = l / 100;
  let anchor = 0;
  LIGHTNESS.forEach((t, i) => {
    if (Math.abs(t - L0) < Math.abs(LIGHTNESS[anchor] - L0)) anchor = i;
  });
  const last = LIGHTNESS.length - 1;
  return STEPS.map((step, i) => {
    if (i === anchor) return { step, hex: toHex(base) };
    let L: number;
    if (i < anchor) {
      const t = anchor === 0 ? 0 : i / anchor;
      L = LIGHTNESS[0] + (L0 - LIGHTNESS[0]) * t;
    } else {
      const t = anchor === last ? 0 : (i - anchor) / (last - anchor);
      L = L0 + (LIGHTNESS[last] - L0) * t;
    }
    const dist = Math.abs(i - anchor) / last;
    const taper = i < anchor ? 1 - 0.75 * dist ** 1.2 : 1 - 0.35 * dist;
    return { step, hex: toHex(clampChroma(L, c * taper, h)) };
  });
}
