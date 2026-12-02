import { test } from "node:test";
import assert from "node:assert/strict";
import { fromHex, fromOklch, scale, toHex, toOklch } from "../src/lib/color";

test("oklch round trip", () => {
  for (const hex of ["#3B82F6", "#F43F5E", "#10B981", "#777777", "#000000", "#FFFFFF"]) {
    const { l, c, h } = toOklch(fromHex(hex));
    assert.equal(toHex(fromOklch(l / 100, c, h)!), hex);
  }
});

test("scale keeps the input and runs light to dark", () => {
  const ramp = scale(fromHex("#3B82F6"));
  assert.equal(ramp.length, 11);
  assert.ok(ramp.some((r) => r.hex === "#3B82F6"));
  const l = ramp.map((r) => toOklch(fromHex(r.hex)).l);
  for (let i = 1; i < l.length; i++) assert.ok(l[i] < l[i - 1], `step ${ramp[i].step} should be darker`);
});

test("scale works for extreme inputs", () => {
  for (const hex of ["#FFFFFF", "#000000", "#FFFF00", "#0000FF"]) {
    const ramp = scale(fromHex(hex));
    assert.equal(ramp.length, 11);
    ramp.forEach((r) => assert.match(r.hex, /^#[0-9A-F]{6}$/));
  }
});
