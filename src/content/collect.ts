// Reads colors or images from the page on request. Returns plain data to the
// background; nothing is changed on the page.

declare global {
  interface Window {
    __glasskitCollect?: (kind: string) => unknown;
  }
}

const LIMIT = 6000;

function elements() {
  return [...document.querySelectorAll("body, body *")].slice(0, LIMIT);
}

function visible(el: Element) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

// Normalise any CSS color (rgb, oklch, color(), named) through a 1px canvas.
const ctx = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
const cache = new Map<string, string | null>();
function toHex(css: string): string | null {
  if (cache.has(css)) return cache.get(css)!;
  let out: string | null = null;
  if (css && css !== "transparent" && css !== "none" && !/^rgba\(.*,\s*0\)$/.test(css)) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a > 25) out = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  cache.set(css, out);
  return out;
}

type Use = "text" | "background" | "border" | "svg";

function colors() {
  const found = new Map<string, { hex: string; count: number; uses: Set<Use> }>();
  const add = (css: string, use: Use, weight = 1) => {
    const hex = toHex(css);
    if (!hex) return;
    const e = found.get(hex) ?? { hex, count: 0, uses: new Set<Use>() };
    e.count += weight;
    e.uses.add(use);
    found.set(hex, e);
  };

  for (const el of elements()) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.opacity === "0") continue;
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    if (hasText) add(cs.color, "text");
    add(cs.backgroundColor, "background", 2);
    for (const m of cs.backgroundImage.matchAll(/(rgba?|oklch|oklab|hsla?|color)\([^)]*\)/g)) add(m[0], "background");
    for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
      if (parseFloat(cs[`border${side}Width`]) > 0) add(cs[`border${side}Color`], "border");
    }
    if (el instanceof SVGElement) {
      add(cs.fill, "svg");
      add(cs.stroke, "svg");
    }
  }

  // Custom properties declared on :root, read from stylesheets we can access.
  const tokens: { name: string; hex: string }[] = [];
  const rootStyle = getComputedStyle(document.documentElement);
  const seen = new Set<string>();
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSStyleRule) || !/^(:root|html)$/.test(rule.selectorText.trim())) continue;
      for (const prop of rule.style) {
        if (!prop.startsWith("--") || seen.has(prop)) continue;
        seen.add(prop);
        const value = rootStyle.getPropertyValue(prop).trim();
        if (!/^(#|rgb|hsl|oklch|oklab|color\()/i.test(value)) continue;
        const hex = toHex(value);
        if (hex) tokens.push({ name: prop, hex });
      }
    }
  }

  const list = [...found.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 64)
    .map((e) => ({ hex: e.hex, count: e.count, uses: [...e.uses] }));
  return { colors: list, tokens: tokens.slice(0, 200) };
}

type Asset = { kind: "image" | "svg" | "icon" | "video"; url?: string; svg?: string; w: number; h: number; alt?: string; duration?: number };

function largestFromSrcset(srcset: string): string | null {
  let best: string | null = null;
  let size = 0;
  for (const part of srcset.split(",")) {
    const [url, d] = part.trim().split(/\s+/);
    const n = parseFloat(d ?? "1") || 1;
    if (url && n >= size) [best, size] = [url, n];
  }
  return best;
}

function assets() {
  const out: Asset[] = [];
  const seen = new Set<string>();
  const abs = (u: string) => {
    try {
      return new URL(u, location.href).href;
    } catch {
      return null;
    }
  };
  const push = (a: Asset) => {
    const key = a.url ?? a.svg!;
    if (seen.has(key)) return;
    if (a.url && a.url.startsWith("data:") && a.url.length > 3_000_000) return;
    seen.add(key);
    out.push(a);
  };

  for (const img of document.images) {
    const src = (img.srcset && largestFromSrcset(img.srcset)) || img.currentSrc || img.src;
    const url = src && abs(src);
    // A larger srcset candidate has unknown size until the assets page loads it.
    const same = url === img.currentSrc;
    if (url) push({ kind: "image", url, w: same ? img.naturalWidth : 0, h: same ? img.naturalHeight : 0, alt: img.alt });
  }
  for (const s of document.querySelectorAll<HTMLSourceElement>("picture source[srcset]")) {
    const src = largestFromSrcset(s.srcset);
    const url = src && abs(src);
    if (url) push({ kind: "image", url, w: 0, h: 0 });
  }
  for (const v of document.querySelectorAll<HTMLVideoElement>("video[poster]")) {
    const url = abs(v.poster);
    if (url) push({ kind: "image", url, w: v.videoWidth, h: v.videoHeight });
  }
  // Videos. Streaming players (YouTube, Bilibili, most social sites) feed the
  // player from blob: URLs in small pieces; those aren't files and are skipped.
  let streams = 0;
  for (const v of document.querySelectorAll<HTMLVideoElement>("video")) {
    const sources = [v.currentSrc, v.src, ...[...v.querySelectorAll("source")].map((s) => s.src)].filter(Boolean);
    const files = sources.filter((src) => !src.startsWith("blob:") && !src.startsWith("mediasource:"));
    if (!files.length) {
      if (sources.length || v.readyState > 0) streams++;
      continue;
    }
    const url = abs(files[0]);
    const duration = Number.isFinite(v.duration) ? Math.round(v.duration) : undefined;
    if (url) push({ kind: "video", url, w: v.videoWidth, h: v.videoHeight, duration });
  }
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    if (!/\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(a.pathname + a.search)) continue;
    const url = abs(a.href);
    if (url) push({ kind: "video", url, w: 0, h: 0, alt: a.textContent?.trim().slice(0, 80) });
  }

  for (const el of elements()) {
    const bg = getComputedStyle(el).backgroundImage;
    if (!bg || bg === "none") continue;
    for (const m of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      const url = abs(m[1]);
      const r = el.getBoundingClientRect();
      if (url) push({ kind: "image", url, w: Math.round(r.width), h: Math.round(r.height) });
    }
  }
  for (const svg of document.querySelectorAll("svg")) {
    if (svg.closest("glasskit-ui")) continue;
    const r = svg.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    if (!clone.getAttribute("width")) clone.setAttribute("width", String(Math.round(r.width)));
    if (!clone.getAttribute("height")) clone.setAttribute("height", String(Math.round(r.height)));
    // currentColor would render black on its own; bake in the computed color.
    clone.style.color = getComputedStyle(svg).color;
    push({ kind: "svg", svg: clone.outerHTML, w: Math.round(r.width), h: Math.round(r.height) });
  }
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel~="apple-touch-icon"], link[rel~="mask-icon"]')) {
    const url = abs(link.href);
    const [w, h] = (link.sizes?.value ?? "").split("x").map(Number);
    if (url) push({ kind: "icon", url, w: w || 0, h: h || 0 });
  }
  const og = document.querySelector<HTMLMetaElement>('meta[property="og:image"], meta[name="twitter:image"]');
  if (og?.content) {
    const url = abs(og.content);
    if (url) push({ kind: "image", url, w: 0, h: 0, alt: "Social preview" });
  }
  return { items: out.slice(0, 600), streams };
}

window.__glasskitCollect = (kind: string) => (kind === "colors" ? colors() : assets());

export {};
