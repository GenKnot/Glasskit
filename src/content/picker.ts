// Eyedropper overlay. Works on a frozen screenshot of the tab, so it behaves
// the same in every browser and never touches the page's own DOM or data.
import { api } from "../lib/api";
import { format, isLight, toHex, type RGB } from "../lib/color";
import { dataUrlToBitmap } from "../lib/image";
import { getSettings } from "../lib/store";
import { copyText, mount, toast } from "./ui";
import { initI18n, t } from "../lib/i18n";

const ZOOM = 12;
const CELLS = 11;
const LOUPE = ZOOM * CELLS;

declare global {
  interface Window {
    __glasskitPicker?: boolean;
  }
}

if (!window.__glasskitPicker) {
  window.__glasskitPicker = true;
  api.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "picker:start") start(msg.image);
  });
}

async function start(image: string) {
  await initI18n();
  const bitmap = await dataUrlToBitmap(image);
  const settings = await getSettings();
  const scale = bitmap.width / innerWidth;

  const src = new OffscreenCanvas(bitmap.width, bitmap.height);
  const sctx = src.getContext("2d", { willReadFrequently: true })!;
  sctx.drawImage(bitmap, 0, 0);
  const pixels = sctx.getImageData(0, 0, bitmap.width, bitmap.height).data;

  const at = (x: number, y: number): RGB => {
    const px = Math.min(bitmap.width - 1, Math.max(0, Math.floor(x * scale)));
    const py = Math.min(bitmap.height - 1, Math.max(0, Math.floor(y * scale)));
    const i = (py * bitmap.width + px) * 4;
    return { r: pixels[i], g: pixels[i + 1], b: pixels[i + 2] };
  };

  const { root, host } = mount(`
    :host { all: initial; }
    .layer { position: fixed; inset: 0; z-index: 2147483647; cursor: none; }
    .shot { position: absolute; inset: 0; width: 100vw; height: 100vh; }
    .loupe { position: absolute; width: ${LOUPE}px; height: ${LOUPE}px; border-radius: 16px; overflow: hidden;
      box-shadow: 0 0 0 1px rgba(0,0,0,.25), 0 0 0 4px rgba(255,255,255,.9), 0 12px 32px rgba(0,0,0,.35);
      pointer-events: none; image-rendering: pixelated; }
    .loupe canvas { width: 100%; height: 100%; display: block; }
    .tag { position: absolute; pointer-events: none; padding: 5px 9px 5px 6px; border-radius: 8px;
      display: flex; align-items: center; gap: 7px; font: 500 12px/1 ui-monospace, "SF Mono", Menlo, monospace;
      background: rgba(20,20,20,.92); color: #fff; letter-spacing: .02em; white-space: nowrap;
      box-shadow: 0 6px 20px rgba(0,0,0,.25); }
    .chip { width: 14px; height: 14px; border-radius: 4px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.25); }
    .hint { position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); pointer-events: none;
      font: 500 12px/1 -apple-system, system-ui, sans-serif; color: #fff; background: rgba(20,20,20,.85);
      padding: 8px 12px; border-radius: 999px; }
  `);

  const layer = document.createElement("div");
  layer.className = "layer";
  const shot = document.createElement("canvas");
  shot.className = "shot";
  shot.width = bitmap.width;
  shot.height = bitmap.height;
  shot.getContext("2d")!.drawImage(bitmap, 0, 0);

  const loupe = document.createElement("div");
  loupe.className = "loupe";
  const lc = document.createElement("canvas");
  lc.width = lc.height = LOUPE * 2;
  loupe.append(lc);
  const lctx = lc.getContext("2d")!;
  lctx.imageSmoothingEnabled = false;

  const tag = document.createElement("div");
  tag.className = "tag";
  const chip = document.createElement("span");
  chip.className = "chip";
  const label = document.createElement("span");
  tag.append(chip, label);

  const hint = document.createElement("div");
  hint.className = "hint";
  hint.textContent = t("pickerHint");

  layer.append(shot, loupe, tag, hint);
  root.append(layer);

  let x = innerWidth / 2;
  let y = innerHeight / 2;

  const draw = () => {
    const sx = Math.floor(x * scale) - (CELLS >> 1);
    const sy = Math.floor(y * scale) - (CELLS >> 1);
    const k = lc.width / CELLS;
    lctx.clearRect(0, 0, lc.width, lc.height);
    lctx.drawImage(src, sx, sy, CELLS, CELLS, 0, 0, lc.width, lc.height);

    lctx.strokeStyle = "rgba(127,127,127,.25)";
    lctx.lineWidth = 1;
    for (let i = 1; i < CELLS; i++) {
      lctx.beginPath();
      lctx.moveTo(i * k + 0.5, 0);
      lctx.lineTo(i * k + 0.5, lc.height);
      lctx.moveTo(0, i * k + 0.5);
      lctx.lineTo(lc.width, i * k + 0.5);
      lctx.stroke();
    }
    const c = at(x, y);
    const mid = (CELLS >> 1) * k;
    lctx.lineWidth = 3;
    lctx.strokeStyle = isLight(c) ? "#000" : "#fff";
    lctx.strokeRect(mid + 1.5, mid + 1.5, k - 3, k - 3);

    // Keep loupe and tag on screen near edges.
    const gap = 18;
    const lx = x + gap + LOUPE > innerWidth ? x - gap - LOUPE : x + gap;
    const ly = y + gap + LOUPE + 34 > innerHeight ? y - gap - LOUPE - 34 : y + gap;
    loupe.style.transform = `translate(${lx}px, ${ly}px)`;
    tag.style.transform = `translate(${lx}px, ${ly + LOUPE + 10}px)`;
    chip.style.background = toHex(c);
    label.textContent = format(c, settings.format);
  };

  const pick = async (keep: boolean) => {
    const c = at(x, y);
    const value = format(c, settings.format);
    await api.runtime.sendMessage({ type: "picked", hex: toHex(c) });
    if (settings.copyOnPick) await copyText(value);
    if (!keep) close();
    toast(settings.copyOnPick ? t("copied", value) : value, toHex(c));
  };

  const close = () => {
    removeEventListener("keydown", onKey, true);
    host.remove();
    bitmap.close();
  };

  const onKey = (e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const step = e.shiftKey ? 10 : 1;
    if (e.key === "Escape") return close();
    if (e.key === "Enter") return pick(e.shiftKey);
    if (e.key === "ArrowLeft") x -= step / scale;
    if (e.key === "ArrowRight") x += step / scale;
    if (e.key === "ArrowUp") y -= step / scale;
    if (e.key === "ArrowDown") y += step / scale;
    x = Math.max(0, Math.min(innerWidth - 1, x));
    y = Math.max(0, Math.min(innerHeight - 1, y));
    draw();
  };

  layer.addEventListener("mousemove", (e) => {
    x = e.clientX;
    y = e.clientY;
    hint.style.opacity = "0";
    requestAnimationFrame(draw);
  });
  layer.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    x = e.clientX;
    y = e.clientY;
    pick(e.shiftKey);
  });
  addEventListener("keydown", onKey, true);
  draw();
}
