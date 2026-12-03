const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const renderDir = path.join(__dirname, "..", "render-video");
const ts = require(require.resolve("typescript", { paths: [renderDir] }));
const sumber = fs.readFileSync(path.join(renderDir, "src", "editor-kode", "ukuran.ts"), "utf8");
const { outputText } = ts.transpileModule(sumber, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 },
});
const ukuran = import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("mengikuti ukuran sumber meskipun lebih besar dari 3840 piksel", async () => {
  const { tentukanUkuran } = await ukuran;
  assert.deepEqual(tentukanUkuran({ lebar: 2160, tinggi: 4096 }, {}), { lebar: 2160, tinggi: 4096 });
  assert.deepEqual(tentukanUkuran({ lebar: 1920, tinggi: 1080 }, {}), { lebar: 1920, tinggi: 1080 });
});

test("mempertahankan ukuran khusus dan ukuran sumber yang tidak diubah", async () => {
  const { tentukanUkuran } = await ukuran;
  const info = { lebar: 2160, tinggi: 4096 };
  assert.deepEqual(tentukanUkuran(info, { lebar: 2024, tinggi: 3840 }), { lebar: 2024, tinggi: 3840 });
  assert.deepEqual(tentukanUkuran(info, { lebar: 1080 }), { lebar: 1080, tinggi: 4096 });
  assert.deepEqual(tentukanUkuran(info, { lebar: 2160, tinggi: 4096 }), info);
});

test("menolak ukuran ganjil, terlalu kecil, atau ukuran khusus di atas batas", async () => {
  const { tentukanUkuran } = await ukuran;
  const info = { lebar: 2160, tinggi: 4096 };
  assert.throws(() => tentukanUkuran(info, { lebar: 2025 }), /genap/);
  assert.throws(() => tentukanUkuran(info, { tinggi: 14 }), /minimal 16/);
  assert.throws(() => tentukanUkuran(info, { tinggi: 4098 }), /maksimal 3840x4096/);
  assert.throws(() => tentukanUkuran(info, { lebar: 3842 }), /maksimal 3840x4096/);
});
