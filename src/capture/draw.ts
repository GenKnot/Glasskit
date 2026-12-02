import type { Shape } from "../lib/db";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Source = CanvasImageSource & { width: number; height: number };
type Line = Extract<Shape, { x1: number }>;

// Sizes scale with the image so marks look the same on 1x and 2x captures.
export const unitOf = (width: number) => Math.max(1, width / 1200);
export const stroke = (size: number, unit: number) => [2.5, 4, 7][size] * unit;
export const fontSize = (size: number, unit: number) => [18, 28, 44][size] * unit;
const block = (size: number, unit: number) => [8, 14, 22][size] * unit;

export const TEXT_FONT = "600 {px}px -apple-system, BlinkMacSystemFont, system-ui, sans-serif";

function arrow(ctx: Ctx, s: Line, unit: number) {
  const w = stroke(s.size, unit);
  const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
  const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
  const head = Math.min(len * 0.6, w * 3 + 10 * unit);
  const bx = s.x2 - Math.cos(angle) * head * 0.8;
  const by = s.y2 - Math.sin(angle) * head * 0.8;
  ctx.strokeStyle = ctx.fillStyle = s.color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(s.x1, s.y1);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s.x2, s.y2);
  ctx.lineTo(s.x2 - Math.cos(angle - 0.45) * head, s.y2 - Math.sin(angle - 0.45) * head);
  ctx.lineTo(s.x2 - Math.cos(angle + 0.45) * head, s.y2 - Math.sin(angle + 0.45) * head);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = w * 0.5;
  ctx.fill();
  ctx.stroke();
}

function box(ctx: Ctx, s: Line, unit: number) {
  const w = stroke(s.size, unit);
  ctx.strokeStyle = s.color;
  ctx.lineWidth = w;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.roundRect(Math.min(s.x1, s.x2), Math.min(s.y1, s.y2), Math.abs(s.x2 - s.x1), Math.abs(s.y2 - s.y1), w * 1.5);
  ctx.stroke();
}

function pen(ctx: Ctx, s: Extract<Shape, { kind: "pen" }>, unit: number) {
  const p = s.points;
  if (p.length < 4) return;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = stroke(s.size, unit);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  // Midpoint quadratics smooth out mouse jitter.
  for (let i = 2; i < p.length - 2; i += 2) {
    ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  }
  ctx.lineTo(p[p.length - 2], p[p.length - 1]);
  ctx.stroke();
}

function text(ctx: Ctx, s: Extract<Shape, { kind: "text" }>, unit: number) {
  const px = fontSize(s.size, unit);
  ctx.font = TEXT_FONT.replace("{px}", String(px));
  ctx.fillStyle = s.color;
  ctx.textBaseline = "top";
  s.text.split("\n").forEach((line, i) => ctx.fillText(line, s.x, s.y + i * px * 1.2));
}

function blur(ctx: Ctx, image: Source, s: Line, unit: number) {
  const x = Math.round(Math.max(0, Math.min(s.x1, s.x2)));
  const y = Math.round(Math.max(0, Math.min(s.y1, s.y2)));
  const w = Math.round(Math.min(image.width - x, Math.abs(s.x2 - s.x1)));
  const h = Math.round(Math.min(image.height - y, Math.abs(s.y2 - s.y1)));
  if (w < 2 || h < 2) return;
  const b = block(s.size, unit);
  const small = new OffscreenCanvas(Math.max(1, Math.ceil(w / b)), Math.max(1, Math.ceil(h / b)));
  small.getContext("2d")!.drawImage(image, x, y, w, h, 0, 0, small.width, small.height);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, small.width, small.height, x, y, w, h);
  ctx.restore();
}

export function drawShape(ctx: Ctx, image: Source, s: Shape, unit: number) {
  ctx.save();
  if (s.kind === "arrow") arrow(ctx, s, unit);
  if (s.kind === "box") box(ctx, s, unit);
  if (s.kind === "pen") pen(ctx, s, unit);
  if (s.kind === "text") text(ctx, s, unit);
  if (s.kind === "blur") blur(ctx, image, s, unit);
  ctx.restore();
}

export function render(ctx: Ctx, image: Source, shapes: Shape[]) {
  const unit = unitOf(image.width);
  ctx.drawImage(image, 0, 0);
  // Pixelation reads the original image, so draw it first and other marks on top.
  for (const s of shapes) if (s.kind === "blur") drawShape(ctx, image, s, unit);
  for (const s of shapes) if (s.kind !== "blur") drawShape(ctx, image, s, unit);
}
