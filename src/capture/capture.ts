import { allCaptures, clearCaptures, deleteCapture, getCapture, pruneCaptures, updateNotes, type Capture, type Shape } from "../lib/db";
import { download, stamp } from "../lib/download";
import { icons } from "../lib/icons";
import { pagesToPdf, type Page } from "../lib/pdf";
import { getSettings } from "../lib/store";
import { drawShape, fontSize, render, unitOf } from "./draw";
import { initI18n, localize, t } from "../lib/i18n";

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const COLORS = ["#F43F5E", "#F59E0B", "#10B981", "#3B82F6", "#141414", "#FFFFFF"];
type Tool = "arrow" | "box" | "pen" | "text" | "blur";

let capture: Capture;
let image: ImageBitmap;
let base: OffscreenCanvas;
let shapes: Shape[] = [];
let redoStack: Shape[] = [];
let tool: Tool = "arrow";
let color = COLORS[0];
let size = 1;
let name = "capture";

const canvas = $<HTMLCanvasElement>("#canvas");
const ctx = canvas.getContext("2d")!;

function paintIcons() {
  document.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => {
    if (!el.firstElementChild) el.insertAdjacentHTML("afterbegin", icons[el.dataset.icon as keyof typeof icons] ?? "");
  });
}

function toast(text: string) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("in");
  setTimeout(() => el.classList.remove("in"), 1600);
}

const sizeLabel = (bytes: number) => {
  const kb = bytes / 1024;
  return kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`;
};

const when = (at: number) =>
  new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(at);

// --- Rendering ---------------------------------------------------------------

// `base` holds the image with committed marks; the visible canvas adds the
// mark being drawn on top, so dragging never re-renders every mark.
function commitRender() {
  const b = base.getContext("2d")!;
  render(b, image, shapes);
  ctx.drawImage(base, 0, 0);
}

function preview(shape: Shape | null) {
  ctx.drawImage(base, 0, 0);
  if (shape) drawShape(ctx, image, shape, unitOf(image.width));
}

let saveTimer = 0;
function commit(shape: Shape) {
  shapes.push(shape);
  redoStack = [];
  changed();
}

function changed() {
  commitRender();
  updateButtons();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => updateNotes(capture.id, shapes), 300) as unknown as number;
}

function updateButtons() {
  $<HTMLButtonElement>("#undo").disabled = shapes.length === 0;
  $<HTMLButtonElement>("#redo").disabled = redoStack.length === 0;
}

const undo = () => {
  const s = shapes.pop();
  if (s) redoStack.push(s);
  changed();
};
const redo = () => {
  const s = redoStack.pop();
  if (s) shapes.push(s);
  changed();
};

// --- Pointer -----------------------------------------------------------------

const point = (e: PointerEvent | MouseEvent) => {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * canvas.width) / r.width, y: ((e.clientY - r.top) * canvas.height) / r.height };
};

let drawing: Shape | null = null;

canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const p = point(e);
  if (tool === "text") return startText(e, p);
  canvas.setPointerCapture(e.pointerId);
  drawing =
    tool === "pen"
      ? { kind: "pen", color, size, points: [p.x, p.y] }
      : { kind: tool, color, size, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
});

canvas.addEventListener("pointermove", (e) => {
  if (!drawing) return;
  const p = point(e);
  if (drawing.kind === "pen") drawing.points.push(p.x, p.y);
  else if (drawing.kind !== "text") {
    drawing.x2 = p.x;
    drawing.y2 = p.y;
    // Shift keeps boxes square and arrows at 45° steps.
    if (e.shiftKey && drawing.kind === "box") {
      const d = Math.max(Math.abs(p.x - drawing.x1), Math.abs(p.y - drawing.y1));
      drawing.x2 = drawing.x1 + Math.sign(p.x - drawing.x1) * d;
      drawing.y2 = drawing.y1 + Math.sign(p.y - drawing.y1) * d;
    }
    if (e.shiftKey && drawing.kind === "arrow") {
      const a = Math.round(Math.atan2(p.y - drawing.y1, p.x - drawing.x1) / (Math.PI / 4)) * (Math.PI / 4);
      const len = Math.hypot(p.x - drawing.x1, p.y - drawing.y1);
      drawing.x2 = drawing.x1 + Math.cos(a) * len;
      drawing.y2 = drawing.y1 + Math.sin(a) * len;
    }
  }
  requestAnimationFrame(() => preview(drawing));
});

canvas.addEventListener("pointerup", () => {
  if (!drawing) return;
  const s = drawing;
  drawing = null;
  const tiny = s.kind === "pen" ? s.points.length < 4 : s.kind !== "text" && Math.hypot(s.x2 - s.x1, s.y2 - s.y1) < 4;
  if (tiny) return preview(null);
  commit(s);
});

function startText(e: PointerEvent, p: { x: number; y: number }) {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const k = r.width / canvas.width;
  const px = fontSize(size, unitOf(image.width));
  const input = document.createElement("textarea");
  input.className = "note-input";
  input.rows = 1;
  Object.assign(input.style, {
    left: `${e.clientX - r.left}px`,
    top: `${e.clientY - r.top}px`,
    fontSize: `${px * k}px`,
    color,
  });
  $("#paper").append(input);
  input.focus();
  setTimeout(() => input.focus());

  const fit = () => {
    input.style.height = "auto";
    input.style.width = "auto";
    input.style.height = `${input.scrollHeight}px`;
    input.style.width = `${Math.max(40, input.scrollWidth + 4)}px`;
  };
  let done = false;
  const finish = (keep: boolean) => {
    if (done) return;
    done = true;
    const value = input.value.replace(/\s+$/, "");
    input.remove();
    if (keep && value) commit({ kind: "text", color, size, x: p.x, y: p.y, text: value });
  };
  input.addEventListener("input", fit);
  input.addEventListener("blur", () => finish(true));
  input.addEventListener("keydown", (ev) => {
    ev.stopPropagation();
    if (ev.key === "Escape") finish(false);
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      finish(true);
    }
  });
  fit();
}

// --- Toolbar -----------------------------------------------------------------

function setTool(t: Tool) {
  tool = t;
  $("#paper").dataset.tool = t;
  document.querySelectorAll<HTMLElement>("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === t)));
}

function buildToolbar() {
  $("#colors").replaceChildren(
    ...COLORS.map((c) => {
      const b = document.createElement("button");
      b.className = "dot";
      b.title = c;
      b.innerHTML = `<i style="background:${c}"></i>`;
      b.onclick = () => {
        color = c;
        document.querySelectorAll(".dot").forEach((d) => d.setAttribute("aria-pressed", String(d === b)));
      };
      b.setAttribute("aria-pressed", String(c === color));
      return b;
    }),
  );
  document.querySelectorAll<HTMLElement>("[data-tool]").forEach((b) => (b.onclick = () => setTool(b.dataset.tool as Tool)));
  document.querySelectorAll<HTMLElement>("[data-size]").forEach((b) => {
    b.setAttribute("aria-pressed", String(Number(b.dataset.size) === size));
    b.onclick = () => {
      size = Number(b.dataset.size);
      document.querySelectorAll("[data-size]").forEach((d) => d.setAttribute("aria-pressed", String(d === b)));
    };
  });
  $("#undo").onclick = undo;
  $("#redo").onclick = redo;
  $("#zoom").onclick = () => {
    const actual = $("#stage").classList.toggle("actual");
    canvas.style.width = actual ? `${canvas.width / devicePixelRatio}px` : "";
  };
  setTool(tool);
}

// --- Export --------------------------------------------------------------------

async function output(type: "image/png" | "image/jpeg"): Promise<Blob> {
  if (!shapes.length && type === "image/png") return capture.blob;
  const c = new OffscreenCanvas(image.width, image.height);
  const x = c.getContext("2d")!;
  // JPEG has no alpha; flatten onto white.
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(base, 0, 0);
  return c.convertToBlob({ type, quality: 0.92 });
}

// PDF pages are capped at 14400pt, so long captures become several pages.
async function pdf() {
  const slice = 19000;
  const pages: Page[] = [];
  for (let y = 0; y < base.height; y += slice) {
    const h = Math.min(slice, base.height - y);
    const c = new OffscreenCanvas(base.width, h);
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, h);
    x.drawImage(base, 0, y, base.width, h, 0, 0, base.width, h);
    const blob = await c.convertToBlob({ type: "image/jpeg", quality: 0.92 });
    pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: base.width, height: h });
  }
  download(pagesToPdf(pages), `${name}.pdf`);
}

async function copy() {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": await output("image/png") })]);
    toast(t("copiedClipboard"));
  } catch {
    toast(t("cantCopyImage"));
  }
}

// --- Views ---------------------------------------------------------------------

function view(which: "editor" | "library" | "missing") {
  $("#editor").hidden = which !== "editor";
  $("#library").hidden = which !== "library";
  $("#missing").hidden = which !== "missing";
  $("#export-tools").hidden = which !== "editor";
  $("#library-tools").hidden = which !== "library";
  $("#to-library").hidden = which === "library";
  $(".bar .sep").hidden = which === "library";
}

async function openEditor(id: string) {
  const found = await getCapture(id);
  if (!found) {
    view("missing");
    $("#title").textContent = t("capture");
    $("#sub").textContent = "";
    return;
  }
  capture = found;
  image = await createImageBitmap(capture.blob);
  base = new OffscreenCanvas(image.width, image.height);
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.style.width = "";
  $("#stage").classList.remove("actual");
  shapes = capture.notes ? [...capture.notes] : [];
  redoStack = [];
  commitRender();
  updateButtons();

  name = `${capture.host || "capture"}${capture.label ? "-" + capture.label.split(" ")[0].toLowerCase() : ""}-${stamp(new Date(capture.at))}`;
  $("#title").textContent = capture.title || capture.host || t("capture");
  document.title = `${capture.title || t("capture")} · Glasskit`;
  $("#sub").textContent = [capture.label, `${capture.width} × ${capture.height}`, sizeLabel(capture.blob.size), when(capture.at)]
    .filter(Boolean)
    .join(" · ");

  const group = $("#group");
  if (capture.group) {
    const siblings = (await allCaptures()).filter((c) => c.group === capture.group).sort((a, b) => a.width - b.width);
    group.replaceChildren(
      ...siblings.map((c) => {
        const b = document.createElement("button");
        b.textContent = c.label ?? `${c.width}px`;
        b.setAttribute("aria-pressed", String(c.id === capture.id));
        b.onclick = () => (location.hash = c.id);
        return b;
      }),
    );
    group.hidden = siblings.length < 2;
  } else group.hidden = true;

  view("editor");
}

async function openLibrary() {
  const items = await allCaptures();
  document.title = `${t("history")} · Glasskit`;
  $("#title").textContent = t("history");
  $("#sub").textContent = t("capturesCount", items.length);
  $("#library-empty").hidden = items.length > 0;
  $("#grid").replaceChildren(
    ...items.map((c) => {
      const card = document.createElement("button");
      card.className = "card";
      card.innerHTML = `<div class="img"></div><div><div class="name"></div><div class="info"></div></div><span class="del" title="${t("delete")}">${icons.trash}</span>`;
      if (c.thumb) card.querySelector<HTMLElement>(".img")!.style.backgroundImage = `url(${URL.createObjectURL(c.thumb)})`;
      card.querySelector(".name")!.textContent = c.title || c.host || t("capture");
      card.querySelector(".info")!.textContent = `${c.host ? c.host + " · " : ""}${c.width} × ${c.height} · ${when(c.at)}`;
      if (c.label) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = c.label;
        card.append(badge);
      }
      card.onclick = () => (location.hash = c.id);
      card.querySelector<HTMLElement>(".del")!.onclick = async (e) => {
        e.stopPropagation();
        await deleteCapture(c.id);
        openLibrary();
      };
      return card;
    }),
  );
  view("library");
}

function route() {
  const id = location.hash.slice(1);
  if (!id || id === "library") openLibrary();
  else openEditor(id);
}

// --- Wire up -------------------------------------------------------------------

paintIcons();
buildToolbar();

$("#png").onclick = async () => download(await output("image/png"), `${name}.png`);
$("#jpg").onclick = async () => download(await output("image/jpeg"), `${name}.jpg`);
$("#pdf").onclick = pdf;
$("#copy").onclick = copy;
$("#to-library").onclick = () => (location.hash = "library");
$("#clear-all").onclick = async () => {
  if (!confirm(t("confirmClearAll"))) return;
  await clearCaptures();
  openLibrary();
};

document.addEventListener("keydown", (e) => {
  if ($("#editor").hidden || (e.target as HTMLElement).tagName === "TEXTAREA") return;
  const mod = e.metaKey || e.ctrlKey;
  const key = e.key.toLowerCase();
  if (mod && key === "z") {
    e.preventDefault();
    e.shiftKey ? redo() : undo();
  } else if (mod && key === "s") {
    e.preventDefault();
    $("#png").click();
  } else if (mod && key === "c" && !getSelection()?.toString()) {
    e.preventDefault();
    copy();
  } else if (!mod) {
    const map: Record<string, Tool> = { a: "arrow", r: "box", p: "pen", t: "text", b: "blur" };
    if (map[key]) setTool(map[key]);
  }
});

addEventListener("hashchange", route);
initI18n().then(() => {
  localize();
  route();
});
getSettings().then((s) => pruneCaptures(s.keepHistory)).catch(() => {});
