import { api } from "../lib/api";
import { contrast, format, FORMATS, fromHex, grade, toHex, type Format } from "../lib/color";
import { allCaptures } from "../lib/db";
import { icons } from "../lib/icons";
import { clearHistory, getColors, getSettings, setPalette, setSettings, type Settings } from "../lib/store";
import { currentLanguage, initI18n, LANGUAGES, localize, setLanguage, t } from "../lib/i18n";

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const ALL_SITES = { origins: ["<all_urls>"] };

let settings: Settings;
let selected: string | null = null;

function paintIcons(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => {
    el.innerHTML = icons[el.dataset.icon as keyof typeof icons] ?? "";
  });
}

function showError(text: string) {
  const el = $("#error");
  el.textContent = text;
  el.hidden = false;
}

const friendly = (err: unknown) => {
  const msg = String((err as Error)?.message ?? err);
  if (/cannot|can't|not allowed|permission|chrome:|about:|extensions gallery|webstore/i.test(msg)) {
    return t("errorProtected");
  }
  return msg;
};

async function run(msg: object, close = true) {
  try {
    const res = await api.runtime.sendMessage(msg);
    if (!res?.ok) throw new Error(res?.error);
    if (close) window.close();
  } catch (err) {
    showError(friendly(err));
  }
}

async function copy(text: string, el?: HTMLElement) {
  await navigator.clipboard.writeText(text);
  if (!el) return;
  el.classList.add("copied");
  setTimeout(() => el.classList.remove("copied"), 1100);
}

const gradeLabel = (ratio: number) => {
  const g = grade(ratio);
  return g === "Fail" ? t("gradeFail") : g === "AA Large" ? t("gradeLarge") : g;
};

const openPage = (path: string) => api.tabs.create({ url: api.runtime.getURL(path) }).then(() => window.close());

// --- Tabs --------------------------------------------------------------------

function showTab(name: string) {
  document.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  document.querySelectorAll<HTMLElement>("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== name));
  try {
    localStorage.setItem("tab", name);
  } catch {}
  if (name === "capture") renderThumbs();
  if (name === "tools") readVision();
}

// --- Color -------------------------------------------------------------------

function renderCurrent() {
  const group = $("#current-group");
  if (!selected) {
    group.hidden = true;
    return;
  }
  group.hidden = false;
  const rgb = fromHex(selected);

  const swatch = $("#swatch");
  swatch.style.background = selected;
  swatch.innerHTML = `<button class="save" title="${t("addToPalette")}">${icons.plus}</button>`;
  swatch.querySelector("button")!.onclick = () => addToPalette(selected!);

  $("#values").replaceChildren(
    ...FORMATS.map((f) => {
      const b = document.createElement("button");
      b.className = "value";
      const v = format(rgb, f);
      b.innerHTML = `<span class="v"></span><span class="k">${f}</span>`;
      b.querySelector(".v")!.textContent = v;
      b.onclick = () => copy(v, b);
      return b;
    }),
  );

  const box = (fg: string, ratio: number) =>
    `<div style="background:${selected};color:${fg}">${ratio.toFixed(2)}<b>${gradeLabel(ratio)}</b></div>`;
  $("#contrast").innerHTML =
    box("#fff", contrast(rgb, { r: 255, g: 255, b: 255 })) + box("#000", contrast(rgb, { r: 0, g: 0, b: 0 }));
}

function swatchButton(hex: string, onRemove?: () => void) {
  const b = document.createElement("button");
  b.className = "sw" + (hex === selected ? " active" : "");
  b.style.background = hex;
  b.title = hex;
  b.onclick = () => select(hex);
  if (onRemove) {
    b.oncontextmenu = (e) => {
      e.preventDefault();
      onRemove();
    };
  }
  return b;
}

async function renderLists() {
  const { history, palette } = await getColors();
  $("#history").replaceChildren(...history.map((h) => swatchButton(h)));
  $("#history-empty").hidden = history.length > 0;
  $("#clear-history").hidden = history.length === 0;

  $("#palette").replaceChildren(
    ...palette.map((h) =>
      swatchButton(h, async () => {
        await setPalette(palette.filter((p) => p !== h));
        renderLists();
      }),
    ),
  );
  $("#palette-empty").hidden = palette.length > 0;
  $("#export-css").hidden = $("#export-json").hidden = palette.length === 0;
}

function select(hex: string) {
  selected = hex;
  renderCurrent();
  renderLists();
}

async function addToPalette(hex: string) {
  const { palette } = await getColors();
  if (!palette.includes(hex)) await setPalette([...palette, hex]);
  renderLists();
}

const exportCss = (palette: string[]) =>
  `:root {\n${palette.map((h, i) => `  --color-${i + 1}: ${format(fromHex(h), settings.format)};`).join("\n")}\n}`;

// --- Capture -----------------------------------------------------------------

async function renderThumbs() {
  const items = (await allCaptures()).slice(0, 6);
  $("#thumbs").replaceChildren(
    ...items.map((c) => {
      const b = document.createElement("button");
      b.className = "thumb";
      b.title = `${c.label ?? c.title} · ${c.width} × ${c.height}`;
      if (c.thumb) b.style.backgroundImage = `url(${URL.createObjectURL(c.thumb)})`;
      b.onclick = () => openPage(`capture.html#${c.id}`);
      return b;
    }),
  );
  $("#thumbs-empty").hidden = items.length > 0;
}

async function capture(mode: string) {
  if (mode === "devices") {
    // Must be requested straight from the click.
    const granted = await api.permissions.request(ALL_SITES);
    if (!granted) return showError(t("devicesNeedAccess"));
  }
  run({ type: "capture", mode });
}

// --- Tools -------------------------------------------------------------------

async function readVision() {
  let mode = "none";
  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await api.scripting.executeScript({
      target: { tabId: tab.id! },
      func: () => document.documentElement.dataset.glasskitVision ?? "none",
    });
    mode = String(result);
  } catch {}
  document.querySelectorAll<HTMLElement>("[data-vision]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vision === mode)));
}

// --- Settings ----------------------------------------------------------------

async function renderAccess() {
  const granted = await api.permissions.contains(ALL_SITES);
  $("#access-state").textContent = granted ? t("granted") : t("notGranted");
  $("#revoke").hidden = !granted;
  $("#access-state").hidden = granted;
}

function renderSettings() {
  const lang = $<HTMLSelectElement>("#language");
  lang.replaceChildren(
    ...[["auto", t("languageAuto")], ...LANGUAGES].map(([code, label]) => {
      const o = document.createElement("option");
      o.value = code;
      o.textContent = label;
      o.selected = code === currentLanguage();
      return o;
    }),
  );
  lang.onchange = async () => {
    await setLanguage(lang.value);
    localize();
    paintIcons();
    renderSettings();
    renderCurrent();
    $("#version").textContent = t("versionLine", api.runtime.getManifest().version);
  };
  $("#format").replaceChildren(
    ...FORMATS.map((f) => {
      const b = document.createElement("button");
      b.textContent = f.toUpperCase();
      b.setAttribute("aria-pressed", String(settings.format === f));
      b.onclick = async () => {
        settings = await setSettings({ format: f as Format });
        renderSettings();
      };
      return b;
    }),
  );
  document.querySelectorAll<HTMLInputElement>("[data-setting]").forEach((input) => {
    const key = input.dataset.setting as keyof Settings;
    input.checked = Boolean(settings[key]);
    input.onchange = async () => {
      settings = await setSettings({ [key]: input.checked });
    };
  });
  renderAccess();
}

async function shortcuts() {
  const all = await api.commands.getAll();
  const mac = navigator.platform.toLowerCase().includes("mac");
  for (const c of all) {
    const el = document.querySelector<HTMLElement>(`kbd[data-key="${c.name}"]`);
    if (!el || !c.shortcut) continue;
    el.textContent = mac
      ? c.shortcut.replace(/Alt\+?|⌥/g, "⌥").replace(/Shift\+?|⇧/g, "⇧").replace(/Ctrl\+?|Command\+?|⌘/g, "⌘").replace(/\+/g, "")
      : c.shortcut;
  }
}

// --- Wire up -----------------------------------------------------------------

async function init() {
  settings = await getSettings();
  await initI18n();
  localize();
  paintIcons();

  document.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => (b.onclick = () => showTab(b.dataset.tab!)));
  let last = "color";
  try {
    last = localStorage.getItem("tab") ?? "color";
  } catch {}
  showTab(last);

  $("#pick").onclick = () => run({ type: "pick" });
  // Native eyedropper can sample anywhere on screen; Chromium only for now.
  if ("EyeDropper" in window) {
    $("#pick-screen").hidden = false;
    $("#pick-tiles").classList.add("two");
    $("#pick-screen").onclick = async () => {
      try {
        const { sRGBHex } = await new (window as any).EyeDropper().open();
        const hex = toHex(fromHex(sRGBHex));
        await api.runtime.sendMessage({ type: "picked", hex });
        if (settings.copyOnPick) await copy(format(fromHex(hex), settings.format));
        select(hex);
      } catch {}
    };
  }
  $("#clear-history").onclick = async () => {
    await clearHistory();
    renderLists();
  };
  $("#export-css").onclick = async (e) => copy(exportCss((await getColors()).palette), e.currentTarget as HTMLElement);
  $("#export-json").onclick = async (e) =>
    copy(JSON.stringify((await getColors()).palette, null, 2), e.currentTarget as HTMLElement);
  $("#open-scale").onclick = () => openPage(`studio.html#scale=${encodeURIComponent(selected ?? "")}`);

  document.querySelectorAll<HTMLElement>("[data-capture]").forEach((b) => (b.onclick = () => capture(b.dataset.capture!)));
  $("#open-library").onclick = () => openPage("capture.html#library");

  $("#measure").onclick = () => run({ type: "measure" });
  $("#ruler").onclick = () => run({ type: "ruler" });
  $("#scale").onclick = () => openPage(`studio.html#scale=${encodeURIComponent(selected ?? "")}`);
  document.querySelectorAll<HTMLElement>("[data-collect]").forEach((b) => (b.onclick = () => run({ type: "collect", kind: b.dataset.collect })));
  document.querySelectorAll<HTMLElement>("[data-vision]").forEach((b) => {
    b.onclick = async () => {
      await run({ type: "vision", mode: b.dataset.vision }, false);
      readVision();
    };
  });

  $("#open-settings").onclick = () => {
    $("#home").hidden = true;
    $("#settings").hidden = false;
    renderSettings();
  };
  $("#close-settings").onclick = () => {
    $("#settings").hidden = true;
    $("#home").hidden = false;
  };
  $("#revoke").onclick = async () => {
    await api.permissions.remove(ALL_SITES);
    renderAccess();
  };
  $("#version").textContent = t("versionLine", api.runtime.getManifest().version);

  const { history } = await getColors();
  selected = history[0] ?? null;
  renderCurrent();
  renderLists();
  shortcuts();
}

// Keep the popup in sync if a pick lands while it is open.
api.storage.onChanged.addListener((changes) => {
  if (changes.history) {
    const next = changes.history.newValue?.[0];
    if (next) selected = next;
    renderCurrent();
    renderLists();
  }
});

init();
