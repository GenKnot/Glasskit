// Color vision simulation. Applies an SVG color matrix to the whole page.
// Matrices from Machado, Oliveira & Fernandes (2009), full severity.
import { api } from "../lib/api";

declare global {
  interface Window {
    __glasskitVision?: boolean;
  }
}

const MATRICES: Record<string, number[]> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  achromatopsia: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};

const ID = "glasskit-vision";

function apply(mode: string) {
  document.getElementById(ID)?.remove();
  document.getElementById(`${ID}-style`)?.remove();
  delete document.documentElement.dataset.glasskitVision;
  const m = MATRICES[mode];
  if (!m) return;

  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.id = ID;
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;";
  const filter = document.createElementNS(ns, "filter");
  filter.id = `${ID}-filter`;
  filter.setAttribute("color-interpolation-filters", "linearRGB");
  const matrix = document.createElementNS(ns, "feColorMatrix");
  matrix.setAttribute("type", "matrix");
  const rows = [m.slice(0, 3), m.slice(3, 6), m.slice(6, 9)].map((r) => `${r.join(" ")} 0 0`);
  matrix.setAttribute("values", [...rows, "0 0 0 1 0"].join(" "));
  filter.append(matrix);
  svg.append(filter);
  document.body.append(svg);

  const style = document.createElement("style");
  style.id = `${ID}-style`;
  style.textContent = `html { filter: url(#${ID}-filter) !important; }`;
  document.head.append(style);
  document.documentElement.dataset.glasskitVision = mode;
}

if (!window.__glasskitVision) {
  window.__glasskitVision = true;
  api.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "vision") apply(msg.mode);
  });
}
