const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const animation = require("../kantor/animation-studio");
const { aiPrompt, packageEntries, project } = require("../kantor/project-v2");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-creative-v1-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const relative of [".ykantor-v22/dokumen", "inbox/motion-uji", "render-video/public/aset-v22",
    "render-video/src/animation-studio/example"]) fs.mkdirSync(path.join(root, relative), { recursive: true });
  fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/ANIMATION-CONTRACT.md"),
    path.join(root, "render-video/src/animation-studio/ANIMATION-CONTRACT.md"));
  fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/contract.ts"),
    path.join(root, "render-video/src/animation-studio/contract.ts"));
  fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/example/AnimationProject.tsx"),
    path.join(root, "render-video/src/animation-studio/example/AnimationProject.tsx"));
  fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/example/README.md"),
    path.join(root, "render-video/src/animation-studio/example/README.md"));
  fs.writeFileSync(path.join(root, "inbox/motion-uji/naskah.json"), JSON.stringify({
    judul: "Diagram yang tumbuh", scenes: [{ narasi: "Satu titik berubah menjadi peta." }], fps: 30, format: "1920x1080",
  }));
  return root;
}

function saveCatalog(root) {
  const guide = "# Panduan Tema Motion\nPakai garis dan warna sesuai tema.\n";
  const template = "export const PassiveTemplate = true;\n";
  const image = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"8\" height=\"8\"><circle cx=\"4\" cy=\"4\" r=\"3\"/></svg>\n";
  const hash = (text) => crypto.createHash("sha256").update(text).digest("hex");
  const guideHash = hash(guide), templateHash = hash(template), assetHash = hash(image);
  fs.writeFileSync(path.join(root, ".ykantor-v22/dokumen", guideHash), guide);
  fs.writeFileSync(path.join(root, ".ykantor-v22/dokumen", templateHash), template);
  fs.writeFileSync(path.join(root, "render-video/public/aset-v22", assetHash + ".svg"), image);
  const themes = [
    { id: "tema-motion-uji", versi: "1", nama: "Tema Motion Uji", supportedModes: ["motion", "animation"], aset: [], dokumen: [
      { lokasi: "Core/SKILL.md", hash: guideHash, binary: false },
      { lokasi: "Core/templates/visual.tsx", hash: templateHash, binary: false },
    ] },
    { id: "aset-library", versi: "2", nama: "Pustaka bersama", supportedModes: ["video", "motion", "animation"], aset: [
      { id: "aset-diagram", hash: assetHash, nama: "diagram.svg", tipe: "gambar" },
    ], dokumen: [] },
  ];
  fs.writeFileSync(path.join(root, ".ykantor-v22/tema.json"), JSON.stringify(themes));
  return { assetHash };
}

function episodeOptions(full) {
  return { full, aset: full, video: full, audio: full, request: "Jaga urutan narasi." };
}

test("Motion Graphics menyimpan creative per episode dan paket salin/ringan/lengkap konsisten", (t) => {
  const root = fixture(t);
  const { assetHash } = saveCatalog(root);
  const saved = {
    mode: "theme", brief: "", theme: { id: "tema-motion-uji", version: "1" },
    assets: [{ id: "aset-diagram", hash: assetHash, themeId: "aset-library", themeVersion: "2", name: "diagram.svg" }],
  };
  fs.writeFileSync(path.join(root, "inbox/motion-uji/creative.json"), JSON.stringify(saved));

  let motion = project(root, "episode", "motion-uji");
  assert.equal(motion.creative.mode, "theme");
  for (const full of [false, true]) {
    const options = episodeOptions(full);
    const copied = aiPrompt(root, motion, options);
    const entries = packageEntries(root, motion, options);
    assert.equal(copied, entries.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input);
    assert.equal(copied, entries.find((entry) => entry.name === "PROMPT-AI.md").input);
    assert.match(copied, /Tema Motion Uji/);
    assert.match(copied, /tema\/Core\/templates\/visual\.tsx/);
    assert.equal(entries.some((entry) => entry.name === "media/aset/aset-diagram.svg" && entry.file), full);
    assert.ok(entries.some((entry) => entry.name === "tema/README.md"));
  }

  saved.mode = "auto";
  fs.writeFileSync(path.join(root, "inbox/motion-uji/creative.json"), JSON.stringify(saved));
  motion = project(root, "episode", "motion-uji");
  assert.equal(motion.creative.theme.id, "tema-motion-uji", "selection stays persisted after leaving theme mode");
  const automatic = aiPrompt(root, motion, episodeOptions(false));
  const light = packageEntries(root, motion, episodeOptions(false));
  const names = light.map((entry) => entry.name);
  assert.equal(automatic, light.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input);
  assert.doesNotMatch(automatic, /Tema Motion Uji|Core\/SKILL\.md|template asli tema aktif/);
  assert.match(automatic, /diagram\.svg/);
  assert(!names.includes("THEME.md"));
  assert(!names.includes("tema/theme.json"));
  assert(!names.includes("tema/Core/SKILL.md"));
  assert(!names.includes("tema/Core/templates/visual.tsx"));
  assert.match(light.find((entry) => entry.name === "creative.json").input, /"theme": null/);
});

test("Animation Studio default auto, enforces Custom, preserves legacy theme choice and suppresses inactive theme in export", (t) => {
  const root = fixture(t);
  saveCatalog(root);
  const created = animation.create(root, { name: "animasi-uji" });
  assert.equal(created.creative.mode, "auto");
  assert.throws(() => animation.create(root, { name: "custom-kosong", creative: { mode: "custom", brief: "" } }), /Custom/);

  const legacy = animation.create(root, { name: "legacy-tema", theme: { id: "tema-motion-uji", version: "1" } });
  assert.equal(legacy.creative.mode, "theme");
  const file = path.join(root, ".ykantor-v22/animation-studio", legacy.id, "project.json");
  const persisted = JSON.parse(fs.readFileSync(file, "utf8"));
  delete persisted.creative;
  fs.writeFileSync(file, JSON.stringify(persisted));
  const reopened = project(root, "animation", legacy.id);
  assert.match(aiPrompt(root, reopened), /Tema Motion Uji/);

  const moved = animation.save(root, legacy.id, {
    ...persisted,
    creative: { mode: "auto", brief: "", theme: { id: "tema-motion-uji", version: "1" } },
    theme: null,
  });
  assert.equal(moved.creative.theme.id, "tema-motion-uji");
  const savedProject = project(root, "animation", legacy.id);
  const prompt = aiPrompt(root, savedProject);
  const packageFiles = packageEntries(root, savedProject, { full: false, aset: false, audio: false });
  const names = packageFiles.map((entry) => entry.name);
  assert.doesNotMatch(prompt, /Tema Motion Uji|Core\/SKILL\.md|THEME\.md/);
  assert(!names.includes("THEME.md"));
  assert(!names.includes("tema/theme.json"));
  assert.match(packageFiles.find((entry) => entry.name === "creative.json").input, /"theme": null/);
});
