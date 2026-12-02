import { api } from "./api";
import type { Format } from "./color";

export type Settings = {
  format: Format;
  copyOnPick: boolean;
  dislikes: boolean;
  ratioBar: boolean;
  keepHistory: boolean;
};

export const DEFAULTS: Settings = {
  format: "hex",
  copyOnPick: true,
  dislikes: true,
  ratioBar: true,
  keepHistory: true,
};

const HISTORY_MAX = 32;

export async function getSettings(): Promise<Settings> {
  const { settings } = await api.storage.local.get("settings");
  return { ...DEFAULTS, ...(settings ?? {}) };
}

export async function setSettings(patch: Partial<Settings>) {
  const settings = { ...(await getSettings()), ...patch };
  await api.storage.local.set({ settings });
  return settings;
}

export async function getColors(): Promise<{ history: string[]; palette: string[] }> {
  const { history = [], palette = [] } = await api.storage.local.get(["history", "palette"]);
  return { history, palette };
}

export async function addHistory(hex: string) {
  const { history } = await getColors();
  const next = [hex, ...history.filter((h) => h !== hex)].slice(0, HISTORY_MAX);
  await api.storage.local.set({ history: next });
}

export async function setPalette(palette: string[]) {
  await api.storage.local.set({ palette });
}

export async function clearHistory() {
  await api.storage.local.set({ history: [] });
}
