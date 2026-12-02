import { api } from "../lib/api";
import { getValue } from "../lib/db";
import { download, stamp } from "../lib/download";
import { icons } from "../lib/icons";
import { zip } from "../lib/zip";
import { initI18n, localize, t } from "../lib/i18n";

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const ALL_SITES = { origins: ["<all_urls>"] };

type Asset = { kind: "image" | "svg" | "icon" | "video"; url?: string; svg?: string; w: number; h: number; alt?: string; duration?: number };
type PageAssets = { title: string; url: string; at: number; items: Asset[]; streams?: number };

let data: PageAssets | undefined;
let filter = "all";
const selected = new Set<number>();
const names = new Map<number, string>();

document.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => {
  el.innerHTML = icons[el.dataset.icon as keyof typeof icons] ?? "";
});

function toast(text: string) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("in");
  setTimeout(() => el.classList.remove("in"), 2000);
}

const EXT = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|mp4|webm|mov|m4v|ogv)$/i;
const KIND_LABEL = () => ({ image: t("kindImage"), svg: "SVG", icon: t("kindIcon"), video: t("kindVideo") });

// Readable, unique file names taken from the URL where possible.
function nameFor(i: number, a: Asset, taken: Set<string>) {
  let base = "";
  let ext = a.kind === "svg" ? "svg" : "";
  if (a.url && !a.url.startsWith("data:")) {
    let last = "";
    try {
      last = decodeURIComponent(new URL(a.url, location.href).pathname.split("/").pop() ?? "");
    } catch {}
    const m = last.match(EXT);
    if (m) {
      ext = m[1].toLowerCase().replace("jpeg", "jpg");
      base = last.slice(0, -m[0].length);
    } else base = last;
  } else if (a.url) {
    ext = a.url.slice(5, a.url.indexOf(";")).split("/")[1]?.replace("svg+xml", "svg").replace("jpeg", "jpg") ?? "";
  }
  base = (base || `${a.kind}-${i + 1}`).replace(/[^\w.-]+/g, "-").slice(0, 60);
  ext ||= a.kind === "video" ? "mp4" : "png";
  let n = `${base}.${ext}`;
  for (let k = 2; taken.has(n); k++) n = `${base}-${k}.${ext}`;
  taken.add(n);
  return n;
}

const svgBlob = (svg: string) => new Blob([svg], { type: "image/svg+xml" });

async function bytes(a: Asset): Promise<Blob> {
  if (a.svg) return svgBlob(a.svg);
  const res = await fetch(a.url!, { credentials: "omit", referrerPolicy: "no-referrer" });
  if (!res.ok) throw new Error(String(res.status));
  return res.blob();
}

const needsAccess = (items: Asset[]) => items.some((a) => a.url && !a.url.startsWith("data:"));

// Asked only when downloading, and only once; revocable from the popup settings.
async function access(items: Asset[]) {
  if (!needsAccess(items)) return true;
  if (await api.permissions.contains(ALL_SITES)) return true;
  return api.permissions.request(ALL_SITES);
}

function visible(): number[] {
  return data!.items.map((_, i) => i).filter((i) => filter === "all" || data!.items[i].kind === filter);
}

function updateBar() {
  const n = selected.size;
  $("#zip-label").textContent = n ? t("downloadZipCount", n) : t("downloadZip");
  $<HTMLButtonElement>("#zip").disabled = n === 0;
  const all = visible().every((i) => selected.has(i));
  $("#select-all").textContent = all && visible().length ? t("selectNone") : t("selectAll");
}

function render() {
  const items = data!.items;
  const ids = visible();
  $("#empty").hidden = ids.length > 0;
  document.querySelectorAll<HTMLElement>("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
  $("#grid").replaceChildren(
    ...ids.map((i) => {
      const a = items[i];
      const el = document.createElement("div");
      el.className = "item";
      el.setAttribute("aria-selected", String(selected.has(i)));
      el.innerHTML = `<button class="preview"><span class="check">${icons.check}</span></button>
        <div><div class="name"></div><div class="info"></div></div>
        <button class="save" title="${t("download")}">${icons.download}</button>`;
      el.querySelector(".name")!.textContent = names.get(i)!;
      const info = el.querySelector(".info")!;
      const describe = (w: number, h: number, secs?: number) =>
        [KIND_LABEL()[a.kind], w && h ? `${w} × ${h}` : "", secs ? `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, "0")}` : ""]
          .filter(Boolean)
          .join(" · ");
      info.textContent = describe(a.w, a.h, a.duration);

      let media: HTMLImageElement | HTMLVideoElement;
      if (a.kind === "video") {
        const video = document.createElement("video");
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.src = a.url!;
        video.onloadedmetadata = () => (info.textContent = describe(video.videoWidth, video.videoHeight, video.duration));
        el.onmouseenter = () => video.play().catch(() => {});
        el.onmouseleave = () => video.pause();
        media = video;
      } else {
        const img = document.createElement("img");
        img.loading = "lazy";
        img.alt = a.alt ?? "";
        img.src = a.svg ? URL.createObjectURL(svgBlob(a.svg)) : a.url!;
        img.onload = () => {
          if (!a.w || !a.h) info.textContent = describe(img.naturalWidth, img.naturalHeight);
        };
        media = img;
      }
      el.querySelector(".preview")!.prepend(media);
      el.querySelector<HTMLElement>(".preview")!.onclick = () => {
        selected.has(i) ? selected.delete(i) : selected.add(i);
        el.setAttribute("aria-selected", String(selected.has(i)));
        updateBar();
      };
      el.querySelector<HTMLElement>(".save")!.onclick = async () => {
        if (!(await access([a]))) return toast(t("needsAccess"));
        try {
          download(await bytes(a), names.get(i)!);
        } catch {
          toast(t("downloadFailed"));
        }
      };
      return el;
    }),
  );
  updateBar();
}

async function downloadZip() {
  const items = [...selected].map((i) => ({ i, a: data!.items[i] }));
  if (!(await access(items.map((x) => x.a)))) return toast(t("needsAccess"));
  const label = $("#zip-label");
  const files: { name: string; data: Uint8Array }[] = [];
  let failed = 0;
  let done = 0;
  const queue = [...items];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try {
        const blob = await bytes(job.a);
        files.push({ name: names.get(job.i)!, data: new Uint8Array(await blob.arrayBuffer()) });
      } catch {
        failed++;
      }
      label.textContent = t("fetching", ++done, items.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  let host = "page";
  try {
    host = new URL(data!.url).hostname;
  } catch {}
  if (files.length) download(zip(files), `${host}-media-${stamp(new Date(data!.at))}.zip`);
  toast(failed ? t("savedSome", files.length, failed) : t("savedAll", files.length));
  updateBar();
}

async function init() {
  data = await getValue<PageAssets>("page-assets");
  if (!data) {
    $("#empty").hidden = false;
    $(".tools").hidden = $("#filters").hidden = true;
    return;
  }
  const taken = new Set<string>();
  data.items.forEach((a, i) => names.set(i, nameFor(i, a, taken)));
  let host = "";
  try {
    host = new URL(data.url).hostname;
  } catch {}
  $("#title").textContent = data.title || host || t("mediaTitle");
  $("#sub").textContent = [t("foundCount", data.items.length), host].filter(Boolean).join(" · ");
  if (data.streams) {
    $("#streams").hidden = false;
    $("#streams").textContent = t("streamsNote", data.streams);
  }

  document.querySelectorAll<HTMLElement>("[data-filter]").forEach((b) => {
    b.onclick = () => {
      filter = b.dataset.filter!;
      render();
    };
  });
  $("#select-all").onclick = () => {
    const ids = visible();
    const all = ids.every((i) => selected.has(i));
    ids.forEach((i) => (all ? selected.delete(i) : selected.add(i)));
    render();
  };
  $("#zip").onclick = downloadZip;
  render();
}

initI18n().then(() => {
  localize();
  init();
});
