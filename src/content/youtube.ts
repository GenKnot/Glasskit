// Shows dislike counts from the Return YouTube Dislike API next to YouTube's
// own dislike button. Read-only: nothing about you or your votes is sent.
import { api } from "../lib/api";
import { getSettings, type Settings } from "../lib/store";
import { initI18n, t } from "../lib/i18n";

type Votes = { likes: number; dislikes: number };

const MARK = "data-glasskit";
let settings: Settings;
let current = "";
let votes: Votes | null = null;

function videoId(): string {
  const u = new URL(location.href);
  if (u.pathname === "/watch") return u.searchParams.get("v") ?? "";
  const m = u.pathname.match(/^\/(shorts|live)\/([\w-]{11})/);
  return m ? m[2] : "";
}

const compact = () =>
  new Intl.NumberFormat(document.documentElement.lang || undefined, { notation: "compact", maximumFractionDigits: 1 });

// Matches both the older kebab-case and the newer camelCase class names.
const TEXT_CLASS = '[class*="ButtonTextContent"], [class*="button-text-content"]';
const LABEL_CLASS = '[class*="WithLabelLabel"], [class*="with-label__label"]';

function targets(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>(
      "ytd-watch-metadata dislike-button-view-model, #top-level-buttons-computed dislike-button-view-model, ytd-reel-video-renderer[is-active] dislike-button-view-model, ytd-shorts dislike-button-view-model",
    ),
  ];
}

function render(host: HTMLElement, text: string) {
  const button = host.querySelector<HTMLElement>("button");
  if (!button) return;

  // Shorts: the label sits under the icon.
  const label = host.querySelector<HTMLElement>(LABEL_CLASS);
  if (label) {
    const span = label.querySelector("span") ?? label;
    if (span.textContent !== text) span.textContent = text;
    return;
  }

  let el = button.querySelector<HTMLElement>(`[${MARK}]`);
  if (!el) {
    // Borrow the like button's text style so the count looks native.
    const like = host.closest("segmented-like-dislike-button-view-model")?.querySelector(`like-button-view-model ${TEXT_CLASS}`);
    el = document.createElement("div");
    el.className = like?.className ?? "yt-spec-button-shape-next__button-text-content";
    el.setAttribute(MARK, "");
    const icon = button.querySelector('[class*="ButtonShapeNextIcon"], [class*="button-shape-next__icon"]');
    icon ? icon.after(el) : button.prepend(el);
    button.className = button.className
      .replace("ytSpecButtonShapeNextIconButton", "ytSpecButtonShapeNextIconLeading")
      .replace("yt-spec-button-shape-next--icon-button", "yt-spec-button-shape-next--icon-leading");
  }
  if (el.textContent !== text) el.textContent = text;
}

function bar(host: HTMLElement, v: Votes) {
  const seg = host.closest<HTMLElement>("segmented-like-dislike-button-view-model");
  if (!seg) return;
  let el = seg.querySelector<HTMLElement>(`[${MARK}-bar]`);
  if (!settings.ratioBar) return el?.remove();
  const total = v.likes + v.dislikes;
  if (!total) return;
  const pct = (v.likes / total) * 100;
  if (!el) {
    el = document.createElement("div");
    el.setAttribute(`${MARK}-bar`, "");
    el.style.cssText =
      "position:absolute;left:12px;right:12px;bottom:-6px;height:2px;border-radius:2px;background:var(--yt-spec-10-percent-layer,rgba(127,127,127,.3));overflow:hidden;pointer-events:none;";
    // No innerHTML: YouTube enforces Trusted Types.
    const fill = document.createElement("div");
    fill.style.cssText = "height:100%;background:var(--yt-spec-text-primary,currentColor);";
    el.append(fill);
    if (getComputedStyle(seg).position === "static") seg.style.position = "relative";
    seg.append(el);
  }
  (el.firstElementChild as HTMLElement).style.width = `${pct}%`;
  el.title = t("likedPercent", pct.toFixed(1));
}

function clear() {
  document.querySelectorAll(`[${MARK}], [${MARK}-bar]`).forEach((el) => el.remove());
  for (const host of targets()) {
    const b = host.querySelector("button");
    if (b) b.className = b.className.replace("ytSpecButtonShapeNextIconLeading", "ytSpecButtonShapeNextIconButton").replace("yt-spec-button-shape-next--icon-leading", "yt-spec-button-shape-next--icon-button");
  }
}

async function update() {
  if (!settings?.dislikes) return;
  const id = videoId();
  if (!id) return;
  if (id !== current) {
    current = id;
    votes = null;
    clear();
    const res = await api.runtime.sendMessage({ type: "ryd", id });
    if (current !== id) return;
    votes = res?.ok ? (res.value as Votes | null) : null;
  }
  if (!votes) return;
  const text = compact().format(votes.dislikes);
  for (const host of targets()) {
    render(host, text);
    bar(host, votes);
  }
}

// YouTube is a single-page app that re-renders these buttons often; a light
// poll is simpler and sturdier than watching the whole DOM.
async function main() {
  await initI18n();
  settings = await getSettings();
  api.storage.onChanged.addListener(async (changes) => {
    if (!changes.settings) return;
    settings = await getSettings();
    current = "";
    clear();
    update();
  });
  document.addEventListener("yt-navigate-finish", () => update());
  setInterval(update, 1000);
  update();
}

main();
