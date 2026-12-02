// UI strings live in _locales/<lang>/messages.json. By default the browser
// picks the language. If you choose one in Settings, that locale's messages
// are copied into storage and used everywhere instead.
import { api } from "./api";

export const LANGUAGES: [string, string][] = [
  ["en", "English"],
  ["zh_CN", "简体中文"],
  ["zh_TW", "繁體中文"],
  ["ja", "日本語"],
  ["ko", "한국어"],
  ["es", "Español"],
  ["fr", "Français"],
  ["de", "Deutsch"],
  ["it", "Italiano"],
  ["pt_BR", "Português (Brasil)"],
  ["ru", "Русский"],
  ["tr", "Türkçe"],
];

type Stored = { lang: string; messages: Record<string, string> };

let chosen: Stored | null = null;

// Call once before rendering text.
export async function initI18n() {
  const { locale } = await api.storage.local.get("locale");
  chosen = locale ?? null;
}

export const t = (key: string, ...subs: (string | number)[]) => {
  const s = subs.map(String);
  const own = chosen?.messages[key];
  if (own !== undefined) return own.replace(/\$(\d)/g, (_, n) => s[Number(n) - 1] ?? "");
  return api.i18n.getMessage(key, s) || key;
};

export const currentLanguage = () => chosen?.lang ?? "auto";
export const uiLanguage = () => (chosen ? chosen.lang.replace("_", "-") : api.i18n.getUILanguage());

async function load(lang: string): Promise<Stored> {
  const res = await fetch(api.runtime.getURL(`_locales/${lang}/messages.json`));
  const raw: Record<string, { message: string }> = await res.json();
  return { lang, messages: Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.message])) };
}

export async function setLanguage(lang: string) {
  if (lang === "auto") await api.storage.local.remove("locale");
  else await api.storage.local.set({ locale: await load(lang) });
  await initI18n();
}

// After an update the stored copy may miss new strings; reload it.
export async function refreshLanguage() {
  const { locale } = await api.storage.local.get("locale");
  if (locale?.lang) await api.storage.local.set({ locale: await load(locale.lang) });
}

export function localize(root: ParentNode = document) {
  document.documentElement.lang = uiLanguage();
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n!)));
  root.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => (el.title = t(el.dataset.i18nTitle!)));
}
