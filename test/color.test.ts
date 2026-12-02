import { test } from "node:test";
import assert from "node:assert/strict";
import { contrast, format, fromHex, toHex } from "../src/lib/color";

test("hex round trip", () => {
  assert.equal(toHex(fromHex("#1a2b3c")), "#1A2B3C");
  assert.deepEqual(fromHex("#fff"), { r: 255, g: 255, b: 255 });
});

test("formats", () => {
  const red = { r: 255, g: 0, b: 0 };
  assert.equal(format(red, "rgb"), "rgb(255, 0, 0)");
  assert.equal(format(red, "hsl"), "hsl(0, 100%, 50%)");
  assert.equal(format(red, "oklch"), "oklch(62.8% 0.258 29.2)");
  assert.equal(format({ r: 128, g: 128, b: 128 }, "oklch"), "oklch(60% 0 0)");
});

test("contrast", () => {
  assert.equal(contrast({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }).toFixed(0), "21");
});
