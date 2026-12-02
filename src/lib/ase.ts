import { fromHex } from "./color";

// Adobe Swatch Exchange, readable by Illustrator, Photoshop, InDesign and Affinity.
export function ase(colors: { name: string; hex: string }[]): Blob {
  const blocks = colors.map(({ name, hex }) => {
    const label = name.slice(0, 60);
    const len = 2 + (label.length + 1) * 2 + 4 + 12 + 2;
    const v = new DataView(new ArrayBuffer(6 + len));
    let o = 0;
    v.setUint16(o, 0x0001);
    v.setUint32((o += 2), len);
    v.setUint16((o += 4), label.length + 1);
    o += 2;
    for (const ch of label) {
      v.setUint16(o, ch.charCodeAt(0));
      o += 2;
    }
    o += 2; // null terminator
    for (const ch of "RGB ") v.setUint8(o++, ch.charCodeAt(0));
    const { r, g, b } = fromHex(hex);
    v.setFloat32(o, r / 255);
    v.setFloat32(o + 4, g / 255);
    v.setFloat32(o + 8, b / 255);
    v.setUint16(o + 12, 2); // normal (not global/spot)
    return new Uint8Array(v.buffer);
  });
  const head = new DataView(new ArrayBuffer(12));
  [0x41, 0x53, 0x45, 0x46].forEach((c, i) => head.setUint8(i, c));
  head.setUint16(4, 1);
  head.setUint16(6, 0);
  head.setUint32(8, blocks.length);
  return new Blob([new Uint8Array(head.buffer), ...blocks] as BlobPart[], { type: "application/octet-stream" });
}
