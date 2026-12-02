// Full-page, area and element capture. Full page scrolls the page (or its main
// scroll container) one screen at a time; the background grabs each frame and stitches.
import { api } from "../lib/api";
import { mount } from "./ui";
import { initI18n, t } from "../lib/i18n";

declare global {
  interface Window {
    __glasskitShoot?: boolean;
  }
}

if (!window.__glasskitShoot) {
  window.__glasskitShoot = true;
  api.runtime.onMessage.addListener((msg) => {
    if (msg?.type !== "shoot:start") return;
    if (msg.mode === "full") full();
    if (msg.mode === "area") area();
    if (msg.mode === "element") element();
  });
}

async function send(type: string, data: object = {}) {
  const res = await api.runtime.sendMessage({ type, ...data });
  if (!res?.ok) throw new Error(res?.error ?? "Capture failed");
  return res.value;
}

const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Rect = { x: number; y: number; w: number; h: number };
type Scroller = { el: Element; top: number; height: number; rect: Rect };

// Some apps lock the body and scroll an inner element instead.
function findScroller(forceDoc = false): Scroller {
  const doc = document.scrollingElement ?? document.documentElement;
  if (forceDoc || doc.scrollHeight > innerHeight + 4) {
    return { el: doc, top: doc.scrollTop, height: doc.scrollHeight, rect: { x: 0, y: 0, w: doc.clientWidth, h: innerHeight } };
  }
  let best: Element | null = null;
  let area = 0;
  for (const el of document.querySelectorAll("body *")) {
    if (el.scrollHeight <= el.clientHeight + 4) continue;
    const oy = getComputedStyle(el).overflowY;
    if (oy !== "auto" && oy !== "scroll") continue;
    const a = el.clientWidth * el.clientHeight;
    if (a > area) [best, area] = [el, a];
  }
  if (!best) {
    return { el: doc, top: doc.scrollTop, height: innerHeight, rect: { x: 0, y: 0, w: doc.clientWidth, h: innerHeight } };
  }
  const r = best.getBoundingClientRect();
  const x = Math.max(0, r.left + best.clientLeft);
  const y = Math.max(0, r.top + best.clientTop);
  const rect = { x, y, w: Math.min(best.clientWidth, innerWidth - x), h: Math.min(best.clientHeight, innerHeight - y) };
  return { el: best, top: best.scrollTop, height: best.scrollHeight, rect };
}

// Fixed and sticky elements would repeat in every frame; hide them after the first.
function hideFloating(scope: Element) {
  const hidden: [HTMLElement, string][] = [];
  for (const el of scope.querySelectorAll<HTMLElement>("*")) {
    const pos = getComputedStyle(el).position;
    if (pos !== "fixed" && pos !== "sticky") continue;
    hidden.push([el, el.style.getPropertyValue("visibility")]);
    el.style.setProperty("visibility", "hidden", "important");
  }
  return () => hidden.forEach(([el, v]) => (v ? el.style.setProperty("visibility", v) : el.style.removeProperty("visibility")));
}

let busy = false;

// crop: an area in document coordinates to cut from the stitched page.
async function full(crop?: Rect) {
  if (busy) return;
  busy = true;
  const style = document.createElement("style");
  style.textContent = `html, body { scrollbar-width: none !important; scroll-behavior: auto !important; }
    html::-webkit-scrollbar, body::-webkit-scrollbar { display: none !important; }`;
  document.documentElement.append(style);
  await frame();

  const s = findScroller(Boolean(crop));
  const scrollEl = s.el;
  const isDoc = scrollEl === (document.scrollingElement ?? document.documentElement);
  const scrollTo = (y: number) => (isDoc ? window.scrollTo(0, y) : (scrollEl.scrollTop = y));
  const scrollTop = () => (isDoc ? window.scrollY : scrollEl.scrollTop);
  const limit = s.rect.h * 80;
  let restore = () => {};
  let total = s.height;

  try {
    await send("shoot:begin", { rect: s.rect, vw: innerWidth });
    let y = 0;
    for (let i = 0; ; i++) {
      scrollTo(y);
      await frame();
      await sleep(120);
      if (i === 1) restore = hideFloating(isDoc ? document.body : scrollEl);
      const top = scrollTop();
      total = Math.min(limit, Math.max(total, scrollEl.scrollHeight));
      await send("shoot:frame", { y: top, progress: (top + s.rect.h) / total });
      if (top + s.rect.h >= total - 1 || top < y - 1) break;
      y = top + s.rect.h;
    }
    total = Math.min(total, scrollTop() + s.rect.h);
  } finally {
    restore();
    style.remove();
    scrollTo(s.top);
    busy = false;
  }
  await send("shoot:done", { total, crop });
}

async function area() {
  if (busy) return;
  busy = true;
  await initI18n();
  const { host, root } = mount(`
    :host { all: initial; }
    .layer { position: fixed; inset: 0; z-index: 2147483647; cursor: crosshair; }
    .shade { position: absolute; inset: 0; background: rgba(0,0,0,.35); }
    .sel { position: absolute; display: none; box-shadow: 0 0 0 9999px rgba(0,0,0,.35), 0 0 0 1px #fff; }
    .layer.dragging .shade { display: none; }
    .size { position: absolute; display: none; padding: 4px 7px; border-radius: 6px; background: rgba(20,20,20,.92);
      color: #fff; font: 500 11px/1 ui-monospace, "SF Mono", Menlo, monospace; pointer-events: none; }
    .hint { position: absolute; left: 50%; top: 20px; transform: translateX(-50%); pointer-events: none;
      font: 500 12px/1 -apple-system, system-ui, sans-serif; color: #fff; background: rgba(20,20,20,.85);
      padding: 8px 12px; border-radius: 999px; }
  `);
  const layer = document.createElement("div");
  layer.className = "layer";
  layer.innerHTML = `<div class="shade"></div><div class="sel"></div><div class="size"></div><div class="hint"></div>`;
  root.append(layer);
  layer.querySelector(".hint")!.textContent = t("areaHint");
  const sel = layer.querySelector<HTMLElement>(".sel")!;
  const size = layer.querySelector<HTMLElement>(".size")!;
  const hint = layer.querySelector<HTMLElement>(".hint")!;

  let ox = 0;
  let oy = 0;
  let rect = { x: 0, y: 0, w: 0, h: 0 };
  let dragging = false;

  const done = async (take: boolean) => {
    removeEventListener("keydown", onKey, true);
    host.remove();
    try {
      if (take && rect.w > 3 && rect.h > 3) {
        await frame();
        await sleep(60);
        await send("shoot:area", { rect, vw: innerWidth });
      }
    } finally {
      busy = false;
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    done(false);
  };

  layer.addEventListener("mousedown", (e) => {
    e.preventDefault();
    dragging = true;
    ox = e.clientX;
    oy = e.clientY;
    layer.classList.add("dragging");
    hint.style.display = "none";
  });
  layer.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    rect = {
      x: Math.min(ox, e.clientX),
      y: Math.min(oy, e.clientY),
      w: Math.abs(e.clientX - ox),
      h: Math.abs(e.clientY - oy),
    };
    Object.assign(sel.style, {
      display: "block",
      left: `${rect.x}px`,
      top: `${rect.y}px`,
      width: `${rect.w}px`,
      height: `${rect.h}px`,
    });
    size.style.display = "block";
    size.textContent = `${Math.round(rect.w)} × ${Math.round(rect.h)}`;
    size.style.left = `${rect.x}px`;
    size.style.top = `${rect.y > 26 ? rect.y - 24 : rect.y + rect.h + 6}px`;
  });
  layer.addEventListener("mouseup", () => done(true));
  addEventListener("keydown", onKey, true);
}

const OVERLAY_CSS = `
  :host { all: initial; }
  .box { position: fixed; pointer-events: none; z-index: 2147483647; border: 1.5px solid #3B82F6;
    background: rgba(59,130,246,.08); border-radius: 2px; transition: all .06s ease-out; }
  .tag { position: fixed; pointer-events: none; z-index: 2147483647; padding: 4px 7px; border-radius: 6px;
    background: rgba(20,20,20,.92); color: #fff; font: 500 11px/1 ui-monospace, "SF Mono", Menlo, monospace;
    white-space: nowrap; }
  .hint { position: fixed; left: 50%; top: 20px; transform: translateX(-50%); pointer-events: none; z-index: 2147483647;
    font: 500 12px/1 -apple-system, system-ui, sans-serif; color: #fff; background: rgba(20,20,20,.85);
    padding: 8px 12px; border-radius: 999px; }
`;

const describe = (el: Element) => {
  const cls = [...el.classList].slice(0, 2).map((c) => "." + c).join("");
  return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + cls;
};

async function element() {
  if (busy) return;
  busy = true;
  await initI18n();
  const { host, root } = mount(OVERLAY_CSS);
  const box = document.createElement("div");
  box.className = "box";
  const tag = document.createElement("div");
  tag.className = "tag";
  const hint = document.createElement("div");
  hint.className = "hint";
  hint.textContent = t("elementHint");
  root.append(box, tag, hint);

  let target: Element | null = null;

  const show = () => {
    if (!target) return;
    const r = target.getBoundingClientRect();
    Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    tag.textContent = `${describe(target)}  ${Math.round(r.width)} × ${Math.round(r.height)}`;
    tag.style.left = `${Math.max(4, r.left)}px`;
    tag.style.top = `${r.top > 28 ? r.top - 24 : Math.min(innerHeight - 24, r.bottom + 6)}px`;
  };

  const onMove = (e: MouseEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || el === host) return;
    target = el;
    show();
  };
  const block = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const cleanup = () => {
    removeEventListener("mousemove", onMove, true);
    removeEventListener("mousedown", block, true);
    removeEventListener("mouseup", block, true);
    removeEventListener("click", onClick, true);
    removeEventListener("keydown", onKey, true);
    host.remove();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      block(e);
      cleanup();
      busy = false;
    }
    if (e.key === "ArrowUp" && target?.parentElement && target.parentElement !== document.documentElement) {
      block(e);
      target = target.parentElement;
      show();
    }
  };
  const onClick = async (e: MouseEvent) => {
    block(e);
    const el = target;
    cleanup();
    if (!el) return void (busy = false);
    try {
      let r = el.getBoundingClientRect();
      if (r.height <= innerHeight && r.width <= innerWidth) {
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
        await frame();
        await sleep(60);
        r = el.getBoundingClientRect();
        const x = Math.max(0, r.left);
        const y = Math.max(0, r.top);
        const rect = { x, y, w: Math.min(r.right, innerWidth) - x, h: Math.min(r.bottom, innerHeight) - y };
        await send("shoot:area", { rect, vw: innerWidth });
        busy = false;
      } else {
        busy = false;
        await full({ x: r.left + scrollX, y: r.top + scrollY, w: Math.min(r.width, innerWidth), h: r.height });
      }
    } catch {
      busy = false;
    }
  };

  addEventListener("mousemove", onMove, true);
  addEventListener("mousedown", block, true);
  addEventListener("mouseup", block, true);
  addEventListener("click", onClick, true);
  addEventListener("keydown", onKey, true);
}
