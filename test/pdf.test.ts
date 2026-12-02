import { test } from "node:test";
import assert from "node:assert/strict";
import { pagesToPdf } from "../src/lib/pdf";

test("pdf structure and xref offsets", async () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const blob = pagesToPdf([{ jpeg, width: 10, height: 20 }, { jpeg, width: 10, height: 5 }]);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const text = new TextDecoder("latin1").decode(bytes);
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.match(text, /\/Count 2/);
  const xref = Number(text.match(/startxref\n(\d+)/)![1]);
  assert.equal(text.slice(xref, xref + 4), "xref");
  // Every xref entry must point at "<n> 0 obj".
  const entries = text.slice(xref).match(/^\d{10} 00000 n $/gm)!;
  entries.forEach((e, i) => assert.equal(text.slice(Number(e.slice(0, 10))).split("\n")[0], `${i + 1} 0 obj`));
});
