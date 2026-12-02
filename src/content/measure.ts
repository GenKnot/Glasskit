// Measure tool. Hover shows an element's size, padding and margin. Click to
// select it, then hover another element to see the distance between them.
// Drag anywhere for a free ruler. Esc clears the selection, then exits; the
// close button or running the tool again also exits.
import { api } from "../lib/api";
import { initI18n, t } from "../lib/i18n";
import { mount } from "./ui";

declare global {
  interface Window {
    __glasskitMeasure?: boolean;
  }
}

if (!window.__glasskitMeasure) {
  window.__glasskitMeasure = true;
  api.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "measure:start") start();
  });
}

const ACCENT = "#F43F5E";
const SELECT = "#3B82F6";
let stopCurrent: (() => void) | null = null;

type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };

async function start() {
  if (stopCurrent) return stopCurrent();
  await initI18n();

  const { host, root } = mount(`
    :host { all: initial; }
    svg { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 2147483647; overflow: visible; }
    text { font: 600 11px -apple-system, system-ui, sans-serif; }
    .bar { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 2147483647;
      display: flex; align-items: center; gap: 10px; padding: 5px 5px 5px 14px; border-radius: 999px;
      font: 500 12px/1 -apple-system, system-ui, sans-serif; color: #fff; background: rgba(20,20,20,.9);
      box-shadow: 0 8px 24px rgba(0,0,0,.25); white-space: nowrap; }
    .bar span { opacity: .85; }
    .bar button { all: unset; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 6px 10px;
      border-radius: 999px; background: rgba(255,255,255,.14); font: inherit; color: #fff; }
    .bar button:hover { background: rgba(255,255,255,.24); }
    kbd { font: 500 10.5px/1 ui-monospace, Menlo, monospace; padding: 2px 4px; border-radius: 4px; background: rgba(255,255,255,.18); }
  `);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const bar = document.createElement("div");
  bar.className = "bar";
  const hint = document.createElement("span");
  hint.textContent = t("measureHint");
  const close = document.createElement("button");
  close.innerHTML = "<kbd>Esc</kbd>";
  close.append(t("exit"));
  close.onclick = () => stop();
  bar.append(hint, close);
  root.append(svg, bar);
  // Our own bar must stay clickable while page clicks are blocked.
  const ours = (e: Event) => e.composedPath().includes(bar);

  let hovered: Element | null = null;
  let selected: Element | null = null;
  let drag: { x: number; y: number; x2: number; y2: number } | null = null;

  const el = (name: string, attrs: Record<string, string | number>) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.append(node);
    return node;
  };

  const rect = (b: Box, fill: string, stroke = "none", dash = "") =>
    el("rect", { x: b.left, y: b.top, width: Math.max(0, b.width), height: Math.max(0, b.height), fill, stroke, "stroke-width": 1, "stroke-dasharray": dash });

  const label = (x: number, y: number, text: string, color = ACCENT) => {
    const w = text.length * 6.4 + 10;
    const lx = Math.min(innerWidth - w - 2, Math.max(2, x - w / 2));
    const ly = Math.min(innerHeight - 20, Math.max(2, y - 9));
    el("rect", { x: lx, y: ly, width: w, height: 18, rx: 4, fill: color });
    const t = el("text", { x: lx + w / 2, y: ly + 12.5, fill: "#fff", "text-anchor": "middle" });
    t.textContent = text;
  };

  const line = (x1: number, y1: number, x2: number, y2: number, text?: string) => {
    el("line", { x1, y1, x2, y2, stroke: ACCENT, "stroke-width": 1 });
    if (text) label((x1 + x2) / 2, (y1 + y2) / 2, text);
  };

  const px = (n: number) => `${Math.round(n)}`;

  const inset = (b: Box, t: number, r: number, btm: number, l: number): Box => {
    const left = b.left + l;
    const top = b.top + t;
    const right = b.right - r;
    const bottom = b.bottom - btm;
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };

  // Box model shading, like browser devtools.
  const boxModel = (target: Element) => {
    const b = target.getBoundingClientRect();
    const cs = getComputedStyle(target);
    const n = (v: string) => parseFloat(v) || 0;
    const margin = inset(b, -n(cs.marginTop), -n(cs.marginRight), -n(cs.marginBottom), -n(cs.marginLeft));
    rect(margin, "rgba(251,146,60,.18)");
    const border = inset(b, n(cs.borderTopWidth), n(cs.borderRightWidth), n(cs.borderBottomWidth), n(cs.borderLeftWidth));
    rect(border, "rgba(74,222,128,.2)");
    const content = inset(border, n(cs.paddingTop), n(cs.paddingRight), n(cs.paddingBottom), n(cs.paddingLeft));
    rect(content, "rgba(96,165,250,.22)");
    rect(b, "none", SELECT);
    label(b.left + b.width / 2, b.bottom + 14, `${px(b.width)} × ${px(b.height)}`, SELECT);
  };

  // Distance between two boxes: gaps when apart, insets when one contains the other.
  const spacing = (a: Box, b: Box) => {
    const contains = (o: Box, i: Box) => o.left <= i.left && o.top <= i.top && o.right >= i.right && o.bottom >= i.bottom;
    if (contains(b, a) || contains(a, b)) {
      const [o, i] = contains(b, a) ? [b, a] : [a, b];
      const cx = i.left + i.width / 2;
      const cy = i.top + i.height / 2;
      if (i.top - o.top > 0.5) line(cx, o.top, cx, i.top, px(i.top - o.top));
      if (o.bottom - i.bottom > 0.5) line(cx, i.bottom, cx, o.bottom, px(o.bottom - i.bottom));
      if (i.left - o.left > 0.5) line(o.left, cy, i.left, cy, px(i.left - o.left));
      if (o.right - i.right > 0.5) line(i.right, cy, o.right, cy, px(o.right - i.right));
      return;
    }
    const midY = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2;
    const midX = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2;
    const overlapY = Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
    const overlapX = Math.min(a.right, b.right) > Math.max(a.left, b.left);
    const y = overlapY ? midY : a.top + a.height / 2;
    const x = overlapX ? midX : a.left + a.width / 2;
    if (b.left >= a.right) line(a.right, y, b.left, y, px(b.left - a.right));
    if (a.left >= b.right) line(b.right, y, a.left, y, px(a.left - b.right));
    if (b.top >= a.bottom) line(x, a.bottom, x, b.top, px(b.top - a.bottom));
    if (a.top >= b.bottom) line(x, b.bottom, x, a.top, px(a.top - b.bottom));
  };

  const draw = () => {
    svg.replaceChildren();
    if (drag) {
      const { x, y, x2, y2 } = drag;
      el("line", { x1: x, y1: y, x2, y2, stroke: ACCENT, "stroke-width": 1.5 });
      el("line", { x1: x, y1: y, x2, y2: y, stroke: ACCENT, "stroke-dasharray": "3 3", opacity: 0.6 });
      el("line", { x1: x2, y1: y, x2, y2, stroke: ACCENT, "stroke-dasharray": "3 3", opacity: 0.6 });
      const dx = Math.abs(x2 - x);
      const dy = Math.abs(y2 - y);
      label(x2, y2 + 18, `${px(dx)} × ${px(dy)} · ${px(Math.hypot(dx, dy))}`);
      return;
    }
    if (selected) {
      const s = selected.getBoundingClientRect();
      rect(s, "rgba(59,130,246,.06)", SELECT);
      if (hovered && hovered !== selected) {
        const h = hovered.getBoundingClientRect();
        rect(h, "none", ACCENT, "4 3");
        spacing(s, h);
      } else {
        label(s.left + s.width / 2, s.bottom + 14, `${px(s.width)} × ${px(s.height)}`, SELECT);
      }
      return;
    }
    if (hovered) boxModel(hovered);
  };

  const block = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };

  let down: { x: number; y: number } | null = null;

  const onMove = (e: MouseEvent) => {
    if (ours(e)) return;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) {
      drag = { x: down.x, y: down.y, x2: e.clientX, y2: e.clientY };
    } else if (!down) {
      const t = document.elementFromPoint(e.clientX, e.clientY);
      if (t && t !== host) hovered = t;
    }
    requestAnimationFrame(draw);
  };
  const onDown = (e: MouseEvent) => {
    if (ours(e)) return;
    block(e);
    down = { x: e.clientX, y: e.clientY };
    drag = null;
  };
  const onUp = (e: MouseEvent) => {
    if (ours(e)) return;
    block(e);
    if (!drag) selected = hovered && hovered !== selected ? hovered : null;
    down = null;
    // Keep the ruler on screen until the next move or click.
    if (!drag) draw();
    else setTimeout(() => (drag = null), 0);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    block(e);
    if (selected || drag) {
      selected = null;
      drag = null;
      draw();
      return;
    }
    stop();
  };
  const redraw = () => requestAnimationFrame(draw);
  const onClick = (e: MouseEvent) => {
    if (!ours(e)) block(e);
  };

  const stop = () => {
    removeEventListener("mousemove", onMove, true);
    removeEventListener("mousedown", onDown, true);
    removeEventListener("mouseup", onUp, true);
    removeEventListener("click", onClick, true);
    removeEventListener("keydown", onKey, true);
    removeEventListener("scroll", redraw, true);
    host.remove();
    stopCurrent = null;
  };
  stopCurrent = stop;

  addEventListener("mousemove", onMove, true);
  addEventListener("mousedown", onDown, true);
  addEventListener("mouseup", onUp, true);
  addEventListener("click", onClick, true);
  addEventListener("keydown", onKey, true);
  addEventListener("scroll", redraw, true);
}
