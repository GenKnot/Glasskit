import { ase } from "../lib/ase";
import { contrast, format, fromHex, isLight, scale, toHex } from "../lib/color";
import { getValue } from "../lib/db";
import { download, stamp } from "../lib/download";
import { icons } from "../lib/icons";
import { getColors, getSettings, setPalette, type Settings } from "../lib/store";
import { initI18n, localize, t } from "../lib/i18n";

const tr = t;

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

type PageColors = {
  title: string;
  url: string;
  at: number;
  colors: { hex: string; count: number; uses: string[] }[];
  tokens: { name: string; hex: string }[];
  image: string[];
};

let settings: Settings;
let page: PageColors | undefined;

document.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => {
  el.innerHTML = icons[el.dataset.icon as keyof typeof icons] ?? "";
});

function toast(text: string) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("in");
  setTimeout(() => el.classList.remove("in"), 1600);
}

async function copy(text: string, what = t("copied", "")) {
  await navigator.clipboard.writeText(text);
  toast(what);
}

const value = (hex: string) => format(fromHex(hex), settings.format);
const ink = (hex: string) => (isLight(fromHex(hex)) ? "#141414" : "#ffffff");

async function addToPalette(hexes: string[]) {
  const { palette } = await getColors();
  const next = [...palette, ...hexes.filter((h) => !palette.includes(h))];
  await setPalette(next);
  toast(t("addedToPalette", next.length - palette.length));
}

// --- Page colors -----------------------------------------------------------------

function allPageColors() {
  if (!page) return [];
  return [...new Set([...page.colors.map((c) => c.hex), ...page.tokens.map((t) => t.hex), ...page.image])];
}

// Swatch card as an image, for moodboards and handoff docs.
async function card(hexes: string[], title: string) {
  const cols = 6;
  const size = 180;
  const gap = 20;
  const pad = 48;
  const rows = Math.ceil(hexes.length / cols);
  const w = pad * 2 + cols * size + (cols - 1) * gap;
  const h = pad * 2 + 56 + rows * (size + 44) + (rows - 1) * gap;
  const c = new OffscreenCanvas(w * 2, h * 2);
  const x = c.getContext("2d")!;
  x.scale(2, 2);
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, w, h);
  x.fillStyle = "#141414";
  x.font = "600 22px -apple-system, system-ui, sans-serif";
  x.fillText(title.slice(0, 70), pad, pad + 20);
  x.font = "400 13px -apple-system, system-ui, sans-serif";
  x.fillStyle = "#6b6b69";
  x.fillText(t("colorCount", hexes.length), pad, pad + 42);
  hexes.forEach((hex, i) => {
    const cx = pad + (i % cols) * (size + gap);
    const cy = pad + 56 + Math.floor(i / cols) * (size + 44 + gap);
    x.fillStyle = hex;
    x.beginPath();
    x.roundRect(cx, cy, size, size, 12);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,.08)";
    x.stroke();
    x.fillStyle = "#141414";
    x.font = "500 13px ui-monospace, Menlo, monospace";
    x.fillText(hex, cx, cy + size + 22);
  });
  return c.convertToBlob({ type: "image/png" });
}

async function renderPage() {
  page = await getValue<PageColors>("page-colors");
  $("#page-empty").hidden = Boolean(page);
  document.querySelectorAll("#page section, #page .head").forEach((el) => ((el as HTMLElement).hidden = !page));
  if (!page) return;

  let host = "";
  try {
    host = new URL(page.url).hostname;
  } catch {}
  $("#page-title").textContent = page.title || host || t("pageColors");
  $("#page-sub").textContent = [host, new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(page.at)]
    .filter(Boolean)
    .join(" · ");

  $("#used-count").textContent = String(page.colors.length);
  $("#used").replaceChildren(
    ...page.colors.map((c) => {
      const b = document.createElement("button");
      b.className = "card";
      b.innerHTML = `<div class="chip" style="background:${c.hex}"></div><div class="hex"></div><div class="uses"></div>`;
      b.querySelector(".hex")!.textContent = c.hex;
      b.querySelector(".uses")!.textContent = c.uses.map((u) => t(`use_${u}`)).join(", ");
      b.title = t("copyValue", value(c.hex));
      b.onclick = () => copy(value(c.hex), t("copied", value(c.hex)));
      return b;
    }),
  );

  $("#tokens-section").hidden = page.tokens.length === 0;
  $("#tokens-count").textContent = String(page.tokens.length);
  $("#tokens").replaceChildren(
    ...page.tokens.map((t) => {
      const b = document.createElement("button");
      b.className = "token";
      b.innerHTML = `<i style="background:${t.hex}"></i><span class="n"></span><span class="v"></span>`;
      b.querySelector(".n")!.textContent = t.name;
      b.querySelector(".v")!.textContent = t.hex;
      b.onclick = () => copy(`var(${t.name})`, tr("copied", `var(${t.name})`));
      return b;
    }),
  );

  $("#image").replaceChildren(
    ...page.image.map((hex) => {
      const b = document.createElement("button");
      b.style.background = hex;
      b.style.color = ink(hex);
      b.innerHTML = `<span>${hex}</span>`;
      b.onclick = () => copy(value(hex), t("copied", value(hex)));
      return b;
    }),
  );
}

const fileBase = () => {
  try {
    return `${new URL(page!.url).hostname}-colors-${stamp(new Date(page!.at))}`;
  } catch {
    return `colors-${stamp()}`;
  }
};

function pageNamed() {
  const named = page!.tokens.map((t) => ({ name: t.name.replace(/^--/, ""), hex: t.hex }));
  const rest = allPageColors()
    .filter((h) => !named.some((n) => n.hex === h))
    .map((hex, i) => ({ name: `color-${i + 1}`, hex }));
  return [...named, ...rest];
}

$("#page-palette").onclick = () => addToPalette(page!.colors.slice(0, 24).map((c) => c.hex));
$("#page-css").onclick = () =>
  copy(`:root {\n${pageNamed().map((c) => `  --${c.name}: ${value(c.hex)};`).join("\n")}\n}`, t("copied", "CSS"));
$("#page-json").onclick = () =>
  copy(JSON.stringify(Object.fromEntries(pageNamed().map((c) => [c.name, c.hex])), null, 2), t("copied", "JSON"));
$("#page-ase").onclick = () => download(ase(pageNamed()), `${fileBase()}.ase`);
$("#page-png").onclick = async () => download(await card(allPageColors(), page!.title || t("pageColors")), `${fileBase()}.png`);

// --- Scale -------------------------------------------------------------------------

let ramp: { step: number; hex: string }[] = [];

const scaleName = () => ($<HTMLInputElement>("#name").value.trim() || "brand").replace(/[^\w-]/g, "-").toLowerCase();

function renderScale(hex: string) {
  const base = fromHex(hex);
  ramp = scale(base);
  const exact = toHex(base);
  $("#ramp").replaceChildren(
    ...ramp.map(({ step, hex }) => {
      const rgb = fromHex(hex);
      const onWhite = contrast(rgb, { r: 255, g: 255, b: 255 });
      const onBlack = contrast(rgb, { r: 0, g: 0, b: 0 });
      const best = Math.max(onWhite, onBlack);
      const b = document.createElement("button");
      b.className = "step" + (hex === exact ? " anchor" : "");
      b.style.background = hex;
      b.style.color = onBlack > onWhite ? "#000" : "#fff";
      b.innerHTML = `<span class="s">${step}</span><span><div class="h">${hex}</div><div class="c">${best.toFixed(1)} ${best >= 4.5 ? "AA" : best >= 3 ? t("gradeLarge") : ""}</div></span>`;
      b.title = t("copyValue", value(hex));
      b.onclick = () => copy(value(hex), `Copied ${scaleName()}-${step}`);
      return b;
    }),
  );
  $<HTMLInputElement>("#hex").value = exact;
  $<HTMLInputElement>("#picker").value = exact.toLowerCase();
  history.replaceState(null, "", `#scale=${encodeURIComponent(exact)}`);
}

$<HTMLInputElement>("#picker").oninput = (e) => renderScale((e.target as HTMLInputElement).value);
$<HTMLInputElement>("#hex").onchange = (e) => {
  const v = (e.target as HTMLInputElement).value.trim();
  if (/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) renderScale(v.startsWith("#") ? v : `#${v}`);
};
$("#scale-palette").onclick = () => addToPalette(ramp.map((r) => r.hex));
$("#scale-v4").onclick = () =>
  copy(`@theme {\n${ramp.map((r) => `  --color-${scaleName()}-${r.step}: ${value(r.hex)};`).join("\n")}\n}`, t("copied", "Tailwind v4"));
$("#scale-v3").onclick = () =>
  copy(`${scaleName()}: {\n${ramp.map((r) => `  ${r.step}: '${r.hex}',`).join("\n")}\n},`, t("copied", "Tailwind v3"));
$("#scale-css").onclick = () =>
  copy(`:root {\n${ramp.map((r) => `  --${scaleName()}-${r.step}: ${value(r.hex)};`).join("\n")}\n}`, t("copied", "CSS"));
$("#scale-json").onclick = () =>
  copy(JSON.stringify({ [scaleName()]: Object.fromEntries(ramp.map((r) => [r.step, r.hex])) }, null, 2), t("copied", "JSON"));
$("#scale-ase").onclick = () =>
  download(ase(ramp.map((r) => ({ name: `${scaleName()}-${r.step}`, hex: r.hex }))), `${scaleName()}-scale.ase`);

// --- Routing -----------------------------------------------------------------------

async function route() {
  const hash = location.hash.slice(1);
  const view = hash.startsWith("scale") ? "scale" : "page";
  document.querySelectorAll<HTMLElement>("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  $("#page").hidden = view !== "page";
  $("#scale").hidden = view !== "scale";
  if (view === "page") {
    document.title = `${t("pageColors")} · Glasskit`;
    renderPage();
  } else {
    document.title = `${t("colorScale")} · Glasskit`;
    const fromHash = decodeURIComponent(hash.split("=")[1] ?? "");
    const start = /^#[0-9a-f]{6}$/i.test(fromHash) ? fromHash : (await getColors()).history[0] ?? "#3B82F6";
    renderScale(start);
  }
}

document.querySelectorAll<HTMLElement>("[data-view]").forEach((b) => {
  b.onclick = () => (location.hash = b.dataset.view === "scale" ? `scale=${encodeURIComponent($<HTMLInputElement>("#hex").value)}` : "page");
});
addEventListener("hashchange", route);

Promise.all([getSettings(), initI18n()]).then(([s]) => {
  settings = s;
  localize();
  route();
});
