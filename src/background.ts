import { api } from "./lib/api";
import { toHex } from "./lib/color";
import { pruneCaptures, putCapture, putValue } from "./lib/db";
import { dataUrlToBitmap, dataUrlToBlob } from "./lib/image";
import { dominant } from "./lib/palette";
import { addHistory, getSettings } from "./lib/store";
import { initI18n, refreshLanguage, t } from "./lib/i18n";

type Rect = { x: number; y: number; w: number; h: number };
type Frame = { blob: Blob; y: number };
// rect: the scrolling area inside the viewport. vw: viewport width in CSS px.
type Session = { frames: Frame[]; rect: Rect; vw: number };
type Shot = { blob: Blob; w: number; h: number };
type Meta = { title: string; url: string; index: number; group?: string; label?: string };

const sessions = new Map<number, Session>();
// Device captures wait on their tab's stitched result instead of opening a page.
const waiting = new Map<number, (shot: Shot) => void>();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Chromium allows ~2 captureVisibleTab calls per second.
let lastShot = 0;
async function shoot(windowId: number): Promise<string> {
  const wait = lastShot + 520 - Date.now();
  if (wait > 0) await sleep(wait);
  lastShot = Date.now();
  return api.tabs.captureVisibleTab(windowId, { format: "png" });
}

async function activeTab() {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function inject(tabId: number, file: string) {
  await api.scripting.executeScript({ target: { tabId }, files: [file] });
}

async function flash(text: string) {
  await api.action.setBadgeBackgroundColor({ color: "#141414" });
  await api.action.setBadgeText({ text });
  setTimeout(() => api.action.setBadgeText({ text: "" }), 2500);
}

const metaOf = (tab: chrome.tabs.Tab): Meta => ({ title: tab.title ?? "", url: tab.url ?? "", index: tab.index ?? 0 });

async function openPage(path: string, index?: number) {
  await api.tabs.create({ url: api.runtime.getURL(path), index: index === undefined ? undefined : index + 1 });
}

// --- Color picker -----------------------------------------------------------

async function startPicker(tab: chrome.tabs.Tab) {
  const image = await shoot(tab.windowId);
  await inject(tab.id!, "picker.js");
  await api.tabs.sendMessage(tab.id!, { type: "picker:start", image });
}

// --- Screenshots -------------------------------------------------------------

type Mode = "visible" | "full" | "area" | "element" | "devices";

async function startCapture(tab: chrome.tabs.Tab, mode: Mode) {
  if (mode === "visible") {
    const url = await shoot(tab.windowId);
    const bmp = await dataUrlToBitmap(url);
    await save({ blob: dataUrlToBlob(url), w: bmp.width, h: bmp.height }, metaOf(tab), true);
    return;
  }
  if (mode === "devices") return captureDevices(tab);
  await inject(tab.id!, "shoot.js");
  await api.tabs.sendMessage(tab.id!, { type: "shoot:start", mode });
}

async function crop(source: Blob | OffscreenCanvas, r: Rect, scale: number): Promise<Shot> {
  const img = source instanceof Blob ? await createImageBitmap(source) : source;
  const w = Math.max(1, Math.round(r.w * scale));
  const h = Math.max(1, Math.round(r.h * scale));
  const canvas = new OffscreenCanvas(w, h);
  canvas.getContext("2d")!.drawImage(img, Math.round(r.x * scale), Math.round(r.y * scale), w, h, 0, 0, w, h);
  return { blob: await canvas.convertToBlob({ type: "image/png" }), w, h };
}

// Canvas limits differ per browser; stay under the strictest.
const MAX_SIDE = 32000;
const MAX_AREA = 200_000_000;

async function stitch(s: Session, total: number) {
  const first = await createImageBitmap(s.frames[0].blob);
  const scale = first.width / s.vw;
  first.close();
  let w = Math.round(s.rect.w * scale);
  let h = Math.round(total * scale);
  const fit = Math.min(1, MAX_SIDE / h, MAX_SIDE / w, Math.sqrt(MAX_AREA / (w * h)));
  w = Math.floor(w * fit);
  h = Math.floor(h * fit);

  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  for (const f of s.frames) {
    const bmp = await createImageBitmap(f.blob);
    const sx = s.rect.x * scale;
    const sy = s.rect.y * scale;
    const sw = s.rect.w * scale;
    const sh = s.rect.h * scale;
    ctx.drawImage(bmp, sx, sy, sw, sh, 0, f.y * scale * fit, sw * fit, sh * fit);
    bmp.close();
  }
  return { canvas, factor: scale * fit };
}

async function thumbnail(blob: Blob) {
  const bmp = await createImageBitmap(blob);
  const w = Math.min(480, bmp.width);
  const k = w / bmp.width;
  // Long pages: keep the top, which is what people recognise.
  const sh = Math.min(bmp.height, Math.round((w * 1.5) / k));
  const canvas = new OffscreenCanvas(w, Math.round(sh * k));
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, bmp.width, sh, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.8 });
}

async function save(shot: Shot, meta: Meta, open: boolean) {
  const id = crypto.randomUUID();
  let host = "";
  try {
    host = new URL(meta.url).hostname;
  } catch {}
  await putCapture({
    id,
    blob: shot.blob,
    thumb: await thumbnail(shot.blob),
    width: shot.w,
    height: shot.h,
    title: meta.title,
    host,
    at: Date.now(),
    group: meta.group,
    label: meta.label,
  });
  pruneCaptures((await getSettings()).keepHistory).catch(() => {});
  if (open) await openPage(`capture.html#${id}`, meta.index);
  return id;
}

// --- Device sizes ------------------------------------------------------------
// Opens the page in temporary windows at each width. Needs the optional
// all-sites permission, which the popup asks for first.

const DEVICES = [
  { label: "deviceMobile", w: 390, h: 844 },
  { label: "deviceTablet", w: 820, h: 1180 },
  { label: "deviceDesktop", w: 1440, h: 900 },
];

function loaded(tabId: number) {
  return new Promise<void>((resolve) => {
    const done = () => {
      api.tabs.onUpdated.removeListener(listener);
      clearTimeout(timer);
      resolve();
    };
    const listener = (id: number, info: chrome.tabs.TabChangeInfo) => {
      if (id === tabId && info.status === "complete") done();
    };
    const timer = setTimeout(done, 20_000);
    api.tabs.onUpdated.addListener(listener);
  });
}

async function captureDevices(tab: chrome.tabs.Tab) {
  await initI18n();
  if (!tab.url?.startsWith("http")) throw new Error(t("errorDevicesWeb"));
  const group = crypto.randomUUID();
  const ids: string[] = [];
  for (const d of DEVICES) {
    const win = await api.windows.create({ url: tab.url, type: "popup", width: d.w, height: d.h, focused: true });
    const temp = win.tabs![0];
    try {
      await loaded(temp.id!);
      // Window size includes browser chrome; nudge until the viewport matches.
      const [{ result: inner }] = await api.scripting.executeScript({ target: { tabId: temp.id! }, func: () => innerWidth });
      if (typeof inner === "number" && inner !== d.w) await api.windows.update(win.id!, { width: d.w + (d.w - inner) });
      await sleep(900);
      await inject(temp.id!, "shoot.js");
      const result = new Promise<Shot>((resolve, reject) => {
        waiting.set(temp.id!, resolve);
        setTimeout(() => reject(new Error(t("errorTimeout"))), 120_000);
      });
      await api.tabs.sendMessage(temp.id!, { type: "shoot:start", mode: "full" });
      const shot = await result;
      ids.push(await save(shot, { ...metaOf(tab), group, label: `${t(d.label)} · ${d.w}` }, false));
    } finally {
      waiting.delete(temp.id!);
      await api.windows.remove(win.id!).catch(() => {});
    }
  }
  await api.windows.update(tab.windowId, { focused: true });
  await openPage(`capture.html#${ids[0]}`, tab.index);
}

// --- Page tools ----------------------------------------------------------------

async function startMeasure(tab: chrome.tabs.Tab) {
  await inject(tab.id!, "measure.js");
  await api.tabs.sendMessage(tab.id!, { type: "measure:start" });
}

async function startRuler(tab: chrome.tabs.Tab) {
  const image = await shoot(tab.windowId);
  await inject(tab.id!, "ruler.js");
  await api.tabs.sendMessage(tab.id!, { type: "ruler:start", image });
}

async function setVision(tab: chrome.tabs.Tab, mode: string) {
  await inject(tab.id!, "vision.js");
  await api.tabs.sendMessage(tab.id!, { type: "vision", mode });
}

async function collect(tab: chrome.tabs.Tab, kind: "colors" | "assets") {
  await inject(tab.id!, "collect.js");
  const [{ result }] = await api.scripting.executeScript({
    target: { tabId: tab.id! },
    func: (k: string) => (window as any).__glasskitCollect(k),
    args: [kind],
  });
  const meta = { title: tab.title ?? "", url: tab.url ?? "", at: Date.now() };
  if (kind === "colors") {
    const url = await shoot(tab.windowId);
    const bmp = await dataUrlToBitmap(url);
    const w = 320;
    const h = Math.round((bmp.height / bmp.width) * w);
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0, w, h);
    const image = dominant(ctx.getImageData(0, 0, w, h).data, 10, 1).map(toHex);
    await putValue("page-colors", { ...meta, ...(result as object), image });
    await openPage("studio.html#page", tab.index);
  } else {
    await putValue("page-assets", { ...meta, ...(result as object) });
    await openPage("assets.html", tab.index);
  }
}

// --- YouTube dislikes --------------------------------------------------------

const votes = new Map<string, { at: number; data: unknown }>();

async function dislikes(id: string) {
  if (!/^[\w-]{11}$/.test(id)) return null;
  const hit = votes.get(id);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.data;
  const res = await fetch(`https://returnyoutubedislikeapi.com/votes?videoId=${id}`, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!res.ok) return null;
  const { likes, dislikes } = await res.json();
  const data = { likes, dislikes };
  votes.set(id, { at: Date.now(), data });
  return data;
}

// --- Messages ----------------------------------------------------------------

async function handle(msg: any, sender: chrome.runtime.MessageSender): Promise<unknown> {
  const tab = sender.tab;
  switch (msg.type) {
    case "pick":
      return startPicker(await activeTab());
    case "capture":
      return startCapture(await activeTab(), msg.mode);
    case "measure":
      return startMeasure(await activeTab());
    case "ruler":
      return startRuler(await activeTab());
    case "vision":
      return setVision(await activeTab(), msg.mode);
    case "collect":
      return collect(await activeTab(), msg.kind);

    case "picked":
      return addHistory(msg.hex);

    case "shoot:begin":
      sessions.set(tab!.id!, { frames: [], rect: msg.rect, vw: msg.vw });
      return;
    case "shoot:frame": {
      const s = sessions.get(tab!.id!);
      if (!s) return;
      s.frames.push({ blob: dataUrlToBlob(await shoot(tab!.windowId)), y: msg.y });
      await api.action.setBadgeText({ tabId: tab!.id, text: `${Math.min(99, Math.round(msg.progress * 100))}%` });
      return;
    }
    case "shoot:done": {
      const s = sessions.get(tab!.id!);
      sessions.delete(tab!.id!);
      await api.action.setBadgeText({ tabId: tab!.id, text: "" });
      if (!s?.frames.length) return;
      const { canvas, factor } = await stitch(s, msg.total);
      const shot = msg.crop
        ? await crop(canvas, msg.crop, factor)
        : { blob: await canvas.convertToBlob({ type: "image/png" }), w: canvas.width, h: canvas.height };
      const resolve = waiting.get(tab!.id!);
      if (resolve) return resolve(shot);
      return save(shot, metaOf(tab!), true);
    }
    case "shoot:area": {
      const url = await shoot(tab!.windowId);
      const scale = (await dataUrlToBitmap(url)).width / msg.vw;
      return save(await crop(dataUrlToBlob(url), msg.rect, scale), metaOf(tab!), true);
    }

    case "ryd":
      return dislikes(msg.id);
  }
}

api.runtime.onMessage.addListener((msg, sender, reply) => {
  handle(msg, sender).then(
    (value) => reply({ ok: true, value }),
    (err) => reply({ ok: false, error: String(err?.message ?? err) }),
  );
  return true;
});

api.runtime.onInstalled.addListener(() => {
  refreshLanguage().catch(() => {});
});

api.commands.onCommand.addListener(async (command) => {
  const tab = await activeTab();
  if (!tab?.id) return;
  try {
    if (command === "pick-color") await startPicker(tab);
    if (command === "capture-full") await startCapture(tab, "full");
    if (command === "capture-area") await startCapture(tab, "area");
    if (command === "measure") await startMeasure(tab);
    if (command === "ruler") await startRuler(tab);
  } catch {
    await flash("!");
  }
});
