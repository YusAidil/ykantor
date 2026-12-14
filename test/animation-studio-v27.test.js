const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const animation = require("../kantor/animation-studio");
const { project, packageEntries, aiPrompt } = require("../kantor/project-v2");

function rootFixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-animation-v27-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "render-video", "src", "animation-studio", "example"), { recursive: true });
  fs.mkdirSync(path.join(root, "render-video", "public", "aset-v22"), { recursive: true });
  fs.mkdirSync(path.join(root, "contoh", "animation-studio", "demo-cerita"), { recursive: true });
  fs.copyFileSync(path.join(__dirname, "../contoh/animation-studio/demo-cerita/sfx.wav"), path.join(root, "contoh/animation-studio/demo-cerita/sfx.wav"));
  fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/example/AnimationProject.tsx"), path.join(root, "render-video/src/animation-studio/example/AnimationProject.tsx"));
    fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/example/README.md"), path.join(root, "render-video/src/animation-studio/example/README.md"));
  fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/contract.ts"), path.join(root, "render-video/src/animation-studio/contract.ts"));
  fs.copyFileSync(path.join(__dirname, "../render-video/src/animation-studio/ANIMATION-CONTRACT.md"), path.join(root, "render-video/src/animation-studio/ANIMATION-CONTRACT.md"));
  return root;
}

const validCode = `import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
export const AnimationScene: React.FC<{project: any}> = ({project}) => <AbsoluteFill>{project.title} {useCurrentFrame()}</AbsoluteFill>;
`;

test("Animation Studio creates a no-MP4 project, validates code, and prepares an isolated Remotion entry", (t) => {
  const root = rootFixture(t);
  fs.writeFileSync(path.join(root, "render-video/src/Root.tsx"), "legacy root stays untouched\n");
  const created = animation.create(root, { name: "Cerita Baru", title: "Cerita Tanpa MP4" });
  assert.equal(created.type, "animation");
  assert.equal(project(root, "animation", created.id).type, "animation");
  assert.equal(fs.existsSync(path.join(root, "inbox", created.id)), false);
  assert.throws(() => animation.validateCode(root, `export const AnimationScene = () => fetch("https://example.test");`), /fetch/);
  assert.throws(() => animation.validateCode(root, `export const Other = () => null;`), /mengekspor komponen/);
  animation.saveCode(root, created.id, validCode);
  const ready = animation.prepare(root, created.id);
  assert.equal(ready.entry, `src/animation-studio/${created.id}/entry.tsx`);
  assert.equal(fs.readFileSync(path.join(root, "render-video/src/Root.tsx"), "utf8"), "legacy root stays untouched\n");
  assert.match(fs.readFileSync(path.join(root, "render-video", ready.entry), "utf8"), /AnimationStudio/);
});

test("Paket AI animation punya kontrak berbeda, paket ringan menghilangkan media, dan paket lengkap menyertakannya", (t) => {
  const root = rootFixture(t);
  const p = animation.createExample(root);
  const minimal = project(root, "animation", p.id);
  const light = packageEntries(root, minimal, { full: false, aset: false, audio: false });
  const complete = packageEntries(root, minimal, { full: true, aset: true, audio: true });
  const lightNames = light.map((entry) => entry.name);
  assert(lightNames.includes("00-BACA-SAYA-DULU.md"));
  assert(lightNames.includes("karakter.json"));
  assert(lightNames.includes("audio.json"));
  assert(lightNames.includes("kode-terakhir/AnimationProject.tsx"));
  assert(!light.some((entry) => entry.file && entry.name.startsWith("media/")));
  assert(complete.some((entry) => entry.file && entry.name.startsWith("media/audio/")));
  const copiedPrompt = aiPrompt(root, minimal, { full: false, aset: false, audio: false });
  const packagePrompt = light.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input;
  assert.equal(copiedPrompt, packagePrompt);
  assert.equal(packagePrompt, light.find((entry) => entry.name === "PROMPT-AI.md").input);
  assert.match(packagePrompt, /Animation director/);
  assert.match(packagePrompt, /Moka \(moka/);
  assert.match(packagePrompt, /dialog.json/);
  assert.match(packagePrompt, /ANIMATION-CONTRACT.md/);
  assert.equal(p.format.durationSeconds, 12.5);
  assert.equal(p.characters.length, 2);
  assert.equal(p.audio[0].kind, "sfx");
});

test("Upload audio memakai deduplikasi konten dan tema lama yang kompatibilitasnya tidak diketahui ditolak", (t) => {
  const root = rootFixture(t);
  const id = animation.create(root, { name: "audio-test" }).id;
  const bytes = Buffer.from("audio fixture");
  const one = animation.saveAudio(root, id, "sfx", "effect.wav", bytes);
  const two = animation.saveAudio(root, id, "sfx", "effect.wav", bytes);
  assert.equal(one.hash, two.hash);
  assert.equal(animation.project(root, id).data.audio.length, 1);
  const themes = path.join(root, ".ykantor-v22", "tema.json");
  fs.mkdirSync(path.dirname(themes), { recursive: true });
  fs.writeFileSync(themes, JSON.stringify([{ id: "old", versi: "1", nama: "Old", aset: [] }]));
  assert.throws(() => animation.create(root, { name: "theme-test", theme: { id: "old", version: "1" } }), /Kompatibilitas tema belum dinyatakan/);
});

test("Creative Core V2 menyimpan medium, memigrasikan proyek lama, dan mengekspor paket konsisten", (t) => {
  const root = rootFixture(t);
  const created = animation.create(root, { name: "medium-3d", creative: { mode: "custom", brief: "bentuk volumetrik", medium: "3d" } });
  assert.equal(created.creative.medium, "3d");
  assert.throws(() => animation.create(root, { name: "medium-invalid", creative: { mode: "auto", brief: "", medium: "xr" } }), /Medium animasi/);

  let saved = animation.project(root, created.id).data;
  saved = animation.save(root, created.id, { ...saved, creative: { mode: "custom", brief: "ganti brief", theme: null } });
  assert.equal(saved.creative.medium, "3d", "perubahan brief tanpa field medium mempertahankan pilihan sebelumnya");
  saved = animation.save(root, created.id, { ...saved, creative: { mode: "auto", brief: "", theme: null } });
  assert.equal(saved.creative.medium, "3d", "perubahan arah visual tidak mereset medium");
  assert.throws(() => aiPrompt(root, animation.project(root, created.id), {
    creative: { ...saved.creative, medium: "xr" },
  }), /Medium animasi tidak dikenal/);

  const loaded = animation.project(root, created.id);
  const options = { full: false, aset: false, audio: false };
  const light = packageEntries(root, loaded, options);
  const complete = packageEntries(root, loaded, { full: true, aset: true, audio: true });
  const read = (entries, name) => JSON.parse(entries.find((entry) => entry.name === name).input);
  for (const entries of [light, complete]) {
    assert.equal(read(entries, "creative.json").medium, "3d");
    assert.equal(read(entries, "manifest.json").creative.medium, "3d");
  }
  const prompt = aiPrompt(root, loaded, options);
  assert.match(prompt, /ThreeCanvas/);
  assert.match(prompt, /3D wajib/);
  assert.equal(prompt, light.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input);
  assert.equal(prompt, light.find((entry) => entry.name === "PROMPT-AI.md").input);

  const old = animation.create(root, { name: "medium-legacy" });
  const file = path.join(root, ".ykantor-v22", "animation-studio", old.id, "project.json");
  const stored = JSON.parse(fs.readFileSync(file, "utf8"));
  delete stored.creative.medium;
  fs.writeFileSync(file, JSON.stringify(stored));
  const migrated = animation.project(root, old.id);
  assert.equal(migrated.data.creative.medium, "auto");
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).creative.medium, "auto");

  const malformed = animation.create(root, { name: "medium-malformed" });
  const malformedFile = path.join(root, ".ykantor-v22", "animation-studio", malformed.id, "project.json");
  const invalid = JSON.parse(fs.readFileSync(malformedFile, "utf8"));
  invalid.creative.medium = "xr";
  fs.writeFileSync(malformedFile, JSON.stringify(invalid));
  assert.throws(() => animation.project(root, malformed.id), /Medium animasi tersimpan tidak valid/);
});

test("Perintah salin sama dengan instruksi ZIP ringan dan lengkap walau status media berbeda", (t) => {
  const root = rootFixture(t);
  const created = animation.create(root, { name: "prompt-media" });
  animation.saveAudio(root, created.id, "music", "musik.wav", Buffer.from("audio fixture"));
  const loaded = animation.project(root, created.id);
  const copied = aiPrompt(root, loaded, { full: false, aset: false, audio: false });
  const light = packageEntries(root, loaded, { full: false, aset: false, audio: false });
  const complete = packageEntries(root, loaded, { full: true, aset: true, audio: true });
  const instruction = (entries) => entries.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input;
  assert.equal(copied, instruction(light));
  assert.equal(copied, instruction(complete));
  assert.notEqual(light.find((entry) => entry.name === "audio.json").input, complete.find((entry) => entry.name === "audio.json").input);
});
