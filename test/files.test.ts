import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32, zip } from "../src/lib/zip";
import { ase } from "../src/lib/ase";

test("crc32 matches the reference value", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("zip reads back with Python's zipfile (checks CRCs)", async () => {
  const blob = zip([
    { name: "a.txt", data: new TextEncoder().encode("hello") },
    { name: "图标/b.svg", data: new TextEncoder().encode("<svg/>") },
  ]);
  const dir = mkdtempSync(join(tmpdir(), "gk-"));
  writeFileSync(join(dir, "t.zip"), new Uint8Array(await blob.arrayBuffer()));
  const script = "import zipfile,sys,json;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps({n:z.read(n).decode() for n in z.namelist()}))";
  const out = JSON.parse(execFileSync("python3", ["-c", script, join(dir, "t.zip")], { encoding: "utf8" }));
  assert.deepEqual(out, { "a.txt": "hello", "图标/b.svg": "<svg/>" });
});

test("ase header and block layout", async () => {
  const buf = new DataView(await ase([{ name: "brand", hex: "#FF0000" }]).arrayBuffer());
  assert.equal(String.fromCharCode(...[0, 1, 2, 3].map((i) => buf.getUint8(i))), "ASEF");
  assert.equal(buf.getUint32(8), 1);
  const len = buf.getUint32(14);
  assert.equal(buf.byteLength, 12 + 6 + len);
  assert.equal(buf.getUint16(18), 6); // "brand" + null
  assert.equal(buf.getFloat32(18 + 2 + 12 + 4), 1); // red channel
});
