// Pixel ruler. Works on a frozen screenshot of the tab, so it measures what
// you see, not the DOM. The crosshair runs to the nearest edge in each
// direction; dragging a rough box snaps it to the object inside.
import { api } from "../lib/api";
import { initI18n, t } from "../lib/i18n";
import { dataUrlToBitmap } from "../lib/image";
import { copyText, mount, toast } from "./ui";

declare global {
  interface Window {
    __glasskitRuler?: boolean;
  }
}

let stopCurrent: (() => void) | null = null;

if (!window.__glasskitRuler) {
  window.__glasskitRuler = true;
  api.runtime.onMessage.addListener((msg) => {
    if (msg?.type !== "ruler:start") return;
    if (stopCurrent) stopCurrent();
    else start(msg.image);
  });
}

const RED = "#F43F5E";
const NS = "http://www.w3.org/2000/svg";

type Box = { x: number; y: number; w: number; h: number };

async function start(image: string) {
  await initI18n();
  const bitmap = await dataUrlToBitmap(image);
  const W = bitmap.width;
  const H = bitmap.height;
  const k = W / innerWidth; // device px per CSS px
  const src = new OffscreenCanvas(W, H);
  const sctx = src.getContext("2d", { willReadFrequently: true })!;
  sctx.drawImage(bitmap, 0, 0);
  const px = sctx.getImageData(0, 0, W, H).data;

  let tolerance = 20;
  const diff = (i: number, j: number) =>
    Math.max(Math.abs(px[i] - px[j]), Math.abs(px[i + 1] - px[j + 1]), Math.abs(px[i + 2] - px[j + 2]));
  const at = (x: number, y: number) => (y * W + x) * 4;

  // Walk from (x, y) until the colour changes. A hard edge shows up as a jump
  // between neighbours; an anti-aliased edge spreads over a few pixels, so we
  // also stop once we've drifted too far from the starting colour.
  const walk = (x: number, y: number, dx: number, dy: number) => {
    const start = at(x, y);
    let cx = x;
    let cy = y;
    for (;;) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) return { x: cx, y: cy };
      const next = at(nx, ny);
      if (diff(at(cx, cy), next) > tolerance || diff(start, next) > tolerance) return { x: cx, y: cy };
      cx = nx;
      cy = ny;
    }
  };

  // Shrink a rough box to the content inside it. The background is the most
  // common colour on the box's border.
  const snap = (b: Box): Box => {
    const x0 = Math.max(0, Math.round(b.x * k));
    const y0 = Math.max(0, Math.round(b.y * k));
    const x1 = Math.min(W - 1, Math.round((b.x + b.w) * k));
    const y1 = Math.min(H - 1, Math.round((b.y + b.h) * k));
    const counts = new Map<number, number>();
    const tally = (x: number, y: number) => {
      const i = at(x, y);
      const key = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2];
      counts.set(key, (counts.get(key) ?? 0) + 1);
    };
    for (let x = x0; x <= x1; x++) tally(x, y0), tally(x, y1);
    for (let y = y0; y <= y1; y++) tally(x0, y), tally(x1, y);
    let bg = 0;
    let best = -1;
    for (const [key, n] of counts) if (n > best) [bg, best] = [key, n];
    const br = bg >> 16;
    const bgG = (bg >> 8) & 255;
    const bb = bg & 255;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -1;
    let maxY = -1;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = at(x, y);
        if (Math.max(Math.abs(px[i] - br), Math.abs(px[i + 1] - bgG), Math.abs(px[i + 2] - bb)) <= tolerance) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (maxX < 0) return b;
    return { x: minX / k, y: minY / k, w: (maxX - minX + 1) / k, h: (maxY - minY + 1) / k };
  };

  const { host, root } = mount(`
    :host { all: initial; }
    .layer { position: fixed; inset: 0; z-index: 2147483647; cursor: none; }
    canvas { position: absolute; inset: 0; width: 100vw; height: 100vh; }
    svg { position: absolute; inset: 0; width: 100vw; height: 100vh; pointer-events: none; overflow: visible; }
    text { font: 600 11.5px -apple-system, system-ui, sans-serif; }
    .bar { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 2147483647; cursor: default;
      display: flex; align-items: center; gap: 10px; padding: 5px 5px 5px 14px; border-radius: 999px;
      font: 500 12px/1 -apple-system, system-ui, sans-serif; color: #fff; background: rgba(20,20,20,.9);
      box-shadow: 0 8px 24px rgba(0,0,0,.25); white-space: nowrap; }
    .bar span { opacity: .85; }
    .bar b { font-weight: 600; font-variant-numeric: tabular-nums; }
    .bar button { all: unset; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 6px 10px;
      border-radius: 999px; background: rgba(255,255,255,.14); font: inherit; color: #fff; }
    .bar button:hover { background: rgba(255,255,255,.24); }
    kbd { font: 500 10.5px/1 ui-monospace, Menlo, monospace; padding: 2px 4px; border-radius: 4px; background: rgba(255,255,255,.18); }
  `);

  const layer = document.createElement("div");
  layer.className = "layer";
  const shot = document.createElement("canvas");
  shot.width = W;
  shot.height = H;
  shot.getContext("2d")!.drawImage(bitmap, 0, 0);
  const svg = document.createElementNS(NS, "svg");
  const bar = document.createElement("div");
  bar.className = "bar";
  const hint = document.createElement("span");
  const tol = document.createElement("b");
  const close = document.createElement("button");
  close.innerHTML = "<kbd>Esc</kbd>";
  close.append(t("exit"));
  bar.append(hint, tol, close);
  layer.append(shot, svg);
  root.append(layer, bar);

  const showTolerance = () => {
    hint.textContent = t("rulerHint");
    tol.textContent = `${t("tolerance")} ${tolerance}`;
  };
  showTolerance();

  let x = innerWidth / 2;
  let y = innerHeight / 2;
  let drag: { x: number; y: number } | null = null;
  let last = "";

  const el = (name: string, attrs: Record<string, string | number> = {}, parent: Element = svg) => {
    const node = document.createElementNS(NS, name);
    for (const [key, v] of Object.entries(attrs)) node.setAttribute(key, String(v));
    parent.append(node);
    return node as SVGElement;
  };
  const set = (node: Element, attrs: Record<string, string | number>) => {
    for (const [key, v] of Object.entries(attrs)) node.setAttribute(key, String(v));
  };
  // Snap to the device pixel grid so 1px lines stay crisp instead of blurring.
  const dpr = devicePixelRatio || 1;
  const crisp = (v: number) => Math.round(v * dpr) / dpr + 0.5 / dpr;
  const size = (w: number, h: number) => `${Math.round(w)} × ${Math.round(h)}`;
  const ease = (p: number) => 1 - (1 - p) ** 3;

  // Label: a pill sized to its text. Built once, moved every frame.
  const makePill = (parent: Element) => {
    const g = el("g", { "pointer-events": "none" }, parent);
    const bg = el("rect", { height: 22, rx: 11, fill: "rgba(20,20,20,.9)" }, g);
    const text = el("text", { fill: "#fff", "text-anchor": "middle", style: "font-variant-numeric: tabular-nums" }, g);
    let current = "";
    let width = 0;
    return {
      g,
      show(cx: number, cy: number, value: string) {
        if (value !== current) {
          current = value;
          text.textContent = `${value} px`;
          width = (text as SVGTextElement).getComputedTextLength() + 18;
          set(bg, { width });
        }
        const x0 = Math.min(innerWidth - width - 4, Math.max(4, cx - width / 2));
        const y0 = Math.min(innerHeight - 26, Math.max(4, cy - 11));
        g.setAttribute("transform", `translate(${x0} ${y0})`);
        set(text, { x: width / 2, y: 15 });
      },
    };
  };

  // Measurement lines with end caps and a soft white halo so they read on any background.
  const makeLine = (parent: Element) => {
    const g = el("g", {}, parent);
    const parts = [0, 1].map((i) =>
      el("path", { fill: "none", stroke: i ? RED : "rgba(255,255,255,.7)", "stroke-width": i ? 1 : 3, "stroke-linecap": "round" }, g),
    );
    return (x1: number, y1: number, x2: number, y2: number) => {
      const v = x1 === x2;
      const d = v
        ? `M${x1 - 4} ${y1}H${x1 + 4}M${x1} ${y1}V${y2}M${x1 - 4} ${y2}H${x1 + 4}`
        : `M${x1} ${y1 - 4}V${y1 + 4}M${x1} ${y1}H${x2}M${x2} ${y1 - 4}V${y1 + 4}`;
      parts.forEach((p) => p.setAttribute("d", d));
    };
  };

  const boxLayer = el("g");
  const dragRect = el("rect", { fill: "none", stroke: RED, "stroke-dasharray": "4 3", visibility: "hidden" });
  // Everything that follows the cursor; hidden while dragging a box.
  const live = el("g");
  const hLine = makeLine(live);
  const vLine = makeLine(live);
  const cross = el("path", { fill: "none", stroke: "#fff", "stroke-width": 1.2, style: "filter: drop-shadow(0 0 1px rgba(0,0,0,.6))" }, live);
  const label = makePill(live);

  type Snap = { from: Box; to: Box; at: number; node: SVGElement; pill: ReturnType<typeof makePill> };
  const snaps: Snap[] = [];

  // Line ends glide to new edges instead of jumping.
  const target = { l: x, r: x, t: y, b: y };
  const shown = { ...target };
  let measured = "";

  const measure = () => {
    const dx = Math.min(W - 1, Math.max(0, Math.floor(x * k)));
    const dy = Math.min(H - 1, Math.max(0, Math.floor(y * k)));
    target.l = walk(dx, dy, -1, 0).x / k;
    target.r = (walk(dx, dy, 1, 0).x + 1) / k;
    target.t = walk(dx, dy, 0, -1).y / k;
    target.b = (walk(dx, dy, 0, 1).y + 1) / k;
    measured = size(target.r - target.l, target.b - target.t);
  };

  let frame = 0;
  const tick = () => {
    frame = 0;
    const now = performance.now();
    let moving = false;

    for (const key of ["l", "r", "t", "b"] as const) {
      const d = target[key] - shown[key];
      shown[key] = Math.abs(d) < 0.3 ? target[key] : shown[key] + d * 0.45;
      if (shown[key] !== target[key]) moving = true;
    }

    for (const s of snaps) {
      const p = Math.min(1, (now - s.at) / 200);
      if (p < 1) moving = true;
      const e = ease(p);
      const b = {
        x: s.from.x + (s.to.x - s.from.x) * e,
        y: s.from.y + (s.to.y - s.from.y) * e,
        w: s.from.w + (s.to.w - s.from.w) * e,
        h: s.from.h + (s.to.h - s.from.h) * e,
      };
      set(s.node, { x: crisp(b.x), y: crisp(b.y), width: Math.round(b.w), height: Math.round(b.h), "fill-opacity": 0.12 * e });
      s.pill.g.setAttribute("opacity", String(e));
      s.pill.show(s.to.x + s.to.w / 2, s.to.y + s.to.h / 2, size(s.to.w, s.to.h));
    }

    if (drag) {
      const b = { x: Math.min(drag.x, x), y: Math.min(drag.y, y), w: Math.abs(x - drag.x), h: Math.abs(y - drag.y) };
      set(dragRect, { x: crisp(b.x), y: crisp(b.y), width: b.w, height: b.h, visibility: "visible" });
    } else dragRect.setAttribute("visibility", "hidden");

    live.setAttribute("visibility", drag ? "hidden" : "visible");
    if (!drag) {
      const cx = crisp(x);
      const cy = crisp(y);
      hLine(crisp(shown.l), cy, crisp(shown.r), cy);
      vLine(cx, crisp(shown.t), cx, crisp(shown.b));
      cross.setAttribute("d", `M${cx - 8} ${cy}H${cx + 8}M${cx} ${cy - 8}V${cy + 8}`);
      // Keep the label out from under the cursor, flipping near the edges.
      const right = x + 140 < innerWidth;
      const below = y + 50 < innerHeight;
      label.show(right ? x + 70 : x - 70, below ? y + 28 : y - 28, measured);
      last = measured;
    }

    if (moving) frame = requestAnimationFrame(tick);
  };
  const draw = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const clearBoxes = () => {
    snaps.length = 0;
    boxLayer.replaceChildren();
  };

  const stop = () => {
    removeEventListener("keydown", onKey, true);
    host.remove();
    bitmap.close();
    stopCurrent = null;
  };
  stopCurrent = stop;
  close.onclick = stop;

  const onKey = (e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") {
      if (snaps.length) {
        clearBoxes();
        return draw();
      }
      return stop();
    }
    if (e.key === "[" || e.key === "-") tolerance = Math.max(0, tolerance - 4);
    if (e.key === "]" || e.key === "=" || e.key === "+") tolerance = Math.min(120, tolerance + 4);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "c" && last) {
      copyText(last);
      toast(t("copied", last));
    }
    if (e.key.startsWith("Arrow")) {
      const step = e.shiftKey ? 10 : 1;
      if (e.key === "ArrowLeft") x -= step;
      if (e.key === "ArrowRight") x += step;
      if (e.key === "ArrowUp") y -= step;
      if (e.key === "ArrowDown") y += step;
    }
    showTolerance();
    measure();
    draw();
  };

  layer.addEventListener("mousemove", (e) => {
    x = e.clientX;
    y = e.clientY;
    if (!drag) measure();
    draw();
  });
  layer.addEventListener("mousedown", (e) => {
    e.preventDefault();
    drag = { x: e.clientX, y: e.clientY };
  });
  layer.addEventListener("mouseup", (e) => {
    if (!drag) return;
    const b = { x: Math.min(drag.x, e.clientX), y: Math.min(drag.y, e.clientY), w: Math.abs(e.clientX - drag.x), h: Math.abs(e.clientY - drag.y) };
    drag = null;
    if (b.w > 4 && b.h > 4) {
      const to = snap(b);
      const g = el("g", { "data-box": "" }, boxLayer);
      const node = el("rect", { fill: RED, "fill-opacity": 0, stroke: RED, "stroke-width": 1 }, g);
      snaps.push({ from: b, to, at: performance.now(), node, pill: makePill(g) });
      last = size(to.w, to.h);
    } else measure();
    draw();
  });
  addEventListener("keydown", onKey, true);
  measure();
  Object.assign(shown, target);
  draw();
}
