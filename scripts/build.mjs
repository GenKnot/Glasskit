// Builds dist/chromium, dist/firefox and dist/safari from one source tree.
import { build, context } from "esbuild";
import { cp, mkdir, rm, writeFile, readFile, readdir } from "node:fs/promises";

const watch = process.argv.includes("--watch");
const pkg = JSON.parse(await readFile("package.json", "utf8"));

const entries = {
  background: "src/background.ts",
  picker: "src/content/picker.ts",
  shoot: "src/content/shoot.ts",
  youtube: "src/content/youtube.ts",
  measure: "src/content/measure.ts",
  ruler: "src/content/ruler.ts",
  vision: "src/content/vision.ts",
  collect: "src/content/collect.ts",
  popup: "src/popup/popup.ts",
  capture: "src/capture/capture.ts",
  studio: "src/studio/studio.ts",
  assets: "src/assets/assets.ts",
};

const statics = [
  ["src/popup/popup.html", "popup.html"],
  ["src/popup/popup.css", "popup.css"],
  ["src/capture/capture.html", "capture.html"],
  ["src/capture/capture.css", "capture.css"],
  ["src/studio/studio.html", "studio.html"],
  ["src/studio/studio.css", "studio.css"],
  ["src/assets/assets.html", "assets.html"],
  ["src/assets/assets.css", "assets.css"],
  ["src/lib/tokens.css", "tokens.css"],
  ["src/icons", "icons"],
];

function manifest(target) {
  const m = {
    manifest_version: 3,
    name: "Glasskit",
    version: pkg.version,
    description: "__MSG_description__",
    default_locale: "en",
    icons: { 16: "icons/16.png", 32: "icons/32.png", 48: "icons/48.png", 128: "icons/128.png" },
    action: { default_popup: "popup.html", default_icon: { 16: "icons/16.png", 32: "icons/32.png" } },
    // activeTab: access to the current tab only after you click or press a shortcut.
    permissions: ["activeTab", "scripting", "storage"],
    // The only remote host: the Return YouTube Dislike API.
    host_permissions: ["https://returnyoutubedislikeapi.com/*"],
    // Asked for at runtime, only for device-size captures and image ZIP downloads.
    optional_host_permissions: ["<all_urls>"],
    content_scripts: [
      {
        matches: ["https://www.youtube.com/*", "https://m.youtube.com/*"],
        js: ["youtube.js"],
        run_at: "document_idle",
      },
    ],
    commands: {
      "pick-color": { suggested_key: { default: "Alt+Shift+C" }, description: "__MSG_cmdPick__" },
      "capture-full": { suggested_key: { default: "Alt+Shift+S" }, description: "__MSG_cmdFull__" },
      "capture-area": { suggested_key: { default: "Alt+Shift+A" }, description: "__MSG_cmdArea__" },
      measure: { suggested_key: { default: "Alt+Shift+M" }, description: "__MSG_cmdMeasure__" },
      // Browsers allow four default shortcuts; set this one in the shortcut settings.
      ruler: { description: "__MSG_cmdRuler__" },
    },
    content_security_policy: { extension_pages: "script-src 'self'; object-src 'none'" },
  };
  if (target === "firefox") {
    m.background = { scripts: ["background.js"] };
    m.browser_specific_settings = { gecko: { id: "glasskit@glasskit.dev", strict_min_version: "128.0" } };
  } else {
    m.background = { service_worker: "background.js" };
    m.minimum_chrome_version = "116";
  }
  return m;
}

// src/locales/<lang>.json is a flat { key: text } map. Browsers want
// _locales/<lang>/messages.json with { key: { message } }. Every locale must
// match English key for key and keep the same $1, $2 substitutions.
async function locales() {
  const en = JSON.parse(await readFile("src/locales/en.json", "utf8"));
  const subs = (text) => (text.match(/\$\d/g) ?? []).sort().join();
  const out = {};
  for (const file of await readdir("src/locales")) {
    const lang = file.replace(".json", "");
    const map = JSON.parse(await readFile(`src/locales/${file}`, "utf8"));
    for (const key of Object.keys(en)) {
      if (!(key in map)) throw new Error(`${lang}: missing "${key}"`);
      if (subs(map[key]) !== subs(en[key])) throw new Error(`${lang}: "${key}" has different substitutions`);
    }
    for (const key of Object.keys(map)) if (!(key in en)) throw new Error(`${lang}: unknown "${key}"`);
    out[lang] = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, { message: v }]));
  }
  return out;
}

const messages = await locales();

async function emit(target) {
  const out = `dist/${target}`;
  await mkdir(out, { recursive: true });
  for (const [lang, data] of Object.entries(messages)) {
    await mkdir(`${out}/_locales/${lang}`, { recursive: true });
    await writeFile(`${out}/_locales/${lang}/messages.json`, JSON.stringify(data, null, 2));
  }
  for (const [from, to] of statics) await cp(from, `${out}/${to}`, { recursive: true });
  await writeFile(`${out}/manifest.json`, JSON.stringify(manifest(target), null, 2));
}

const options = {
  entryPoints: entries,
  bundle: true,
  format: "iife",
  target: ["chrome116", "firefox128", "safari16"],
  outdir: "dist/.js",
  minify: false,
  legalComments: "none",
  logLevel: "info",
};

async function copyJs() {
  for (const target of ["chromium", "firefox", "safari"]) {
    await emit(target);
    await cp("dist/.js", `dist/${target}`, { recursive: true });
  }
}

await rm("dist", { recursive: true, force: true });

if (watch) {
  const ctx = await context({
    ...options,
    plugins: [{ name: "copy", setup: (b) => b.onEnd(() => copyJs()) }],
  });
  await ctx.watch();
} else {
  await build(options);
  await copyJs();
  await rm("dist/.js", { recursive: true });
}
