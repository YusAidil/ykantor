const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const animation = require("../kantor/animation-studio");
const { aiPrompt, project } = require("../kantor/project-v2");
const { buildAiPrompt } = require("../kantor/ai-prompt");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ykantor-audio-v21-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "render-video", "public", "aset-v22"), { recursive: true });
  return root;
}

function create(root, name, request = "") {
  return animation.create(root, { name, title: name, request });
}

function mixerFor(data, values) {
  return Object.fromEntries(Object.entries(data.mixer).map(([key, current]) => [key, { ...current, ...(values[key] || {}) }]));
}

test("audio rules reach generated prompts for edit, episode, and animation", () => {
  for (const type of ["edit", "episode", "animation"]) {
    const p = { type, name: "audio-profile-test", assets: [], data: { creative: { mode: "auto", medium: "auto" },
      script: { text: "", storyboard: [] }, characters: [], dialogue: [], audio: [] } };
    const prompt = buildAiPrompt({ p, info: { durasiDtk: 12, lebar: 1080, tinggi: 1920, fps: 30, adaAudio: true },
      options: { creative: { mode: "auto", medium: "auto" } }, customRequest: "Tambahkan musik dan SFX bila dibutuhkan." });
    assert.match(prompt, /Creative Core V2\.1/);
    assert.match(prompt, /Audio yang dapat diputar/);
    assert.match(prompt, /Bila diminta suara, buat trek nyata di kode/);
    assert.match(prompt, /musik|music/i);
    assert.match(prompt, /SFX/i);
  }
});

test("V2.1 prompt and AUDIO-KIT are identical in copy, light ZIP, and complete ZIP", (t) => {
  const root = fixture(t);
  const created = create(root, "audio-prompt", "Tambahkan musik lembut dan SFX yang sinkron.");
  const current = project(root, "animation", created.id);
  for (const full of [false, true]) {
    const options = { full, aset: full, audio: full };
    const copied = aiPrompt(root, current, options);
    const entries = animation.packageEntries(root, current, options);
    assert.equal(copied, entries.find((entry) => entry.name === "00-BACA-SAYA-DULU.md").input);
    assert.equal(copied, entries.find((entry) => entry.name === "PROMPT-AI.md").input);
    assert.match(copied, /Creative Core V2\.1/);
    assert.match(copied, /Bila diminta suara, buat trek nyata di kode/);
    assert.match(copied, /musik|music/i);
    assert.match(copied, /SFX/i);
    assert.equal(entries.find((entry) => entry.name === "AUDIO-KIT.md").input,
      fs.readFileSync(path.join(__dirname, "../kantor/AUDIO-KIT.md"), "utf8"));
    assert(entries.find((entry) => entry.name === "manifest.json").input.includes("AUDIO-KIT.md"));
  }
});

test("legacy Animation Studio projects keep auto medium and receive V2.1 audio guidance", (t) => {
  const root = fixture(t);
  const created = create(root, "audio-legacy");
  const file = path.join(root, ".ykantor-v22", "animation-studio", created.id, "project.json");
  const stored = JSON.parse(fs.readFileSync(file, "utf8"));
  delete stored.creative;
  fs.writeFileSync(file, JSON.stringify(stored));
  const reopened = project(root, "animation", created.id);
  assert.equal(reopened.data.creative.medium, "auto");
  assert.match(aiPrompt(root, reopened), /Creative Core V2\.1/);
  assert.match(aiPrompt(root, reopened), /## Audio yang dapat diputar/);
});

test("audio warning is static, advisory, respects silence and real audio evidence", (t) => {
  const root = fixture(t);
  const requested = create(root, "audio-requested", "Tambahkan musik dan efek suara SFX.");
  const textOnly = `export const AnimationScene = () => <div>Sfx BZZT! Musik!</div>;`;
  const warning = animation.saveCode(root, requested.id, textOnly).validation.audioWarning;
  assert.match(warning, /pemeriksaan statis tidak menemukan trek proyek atau pemutar Audio/i);
  assert.match(warning, /indikasi/i);
  assert.equal(animation.prepare(root, requested.id).composition, "AnimationStudio", "warning must not block preview or render");

  const player = create(root, "audio-player", "Tambahkan musik dan SFX.");
  const withPlayer = `import { Audio as SoundPlayer } from "remotion"; export const AnimationScene = () => <SoundPlayer src="data:audio/wav;base64,AA==" />;`;
  assert.equal(animation.saveCode(root, player.id, withPlayer).validation.audioWarning, null);

  const tracked = create(root, "audio-track", "Tambahkan musik.");
  animation.saveAudio(root, tracked.id, "music", "music.wav", Buffer.from("test audio"));
  assert.equal(animation.saveCode(root, tracked.id, textOnly).validation.audioWarning, null);

  const silent = create(root, "audio-silent", "Hening, tanpa musik dan SFX.");
  assert.equal(animation.saveCode(root, silent.id, textOnly).validation.audioWarning, null);
});

test("uploaded Animation Studio audio applies category/master mute, gain and fades", (t) => {
  const root = fixture(t);
  const created = create(root, "audio-mixer");
  animation.saveAudio(root, created.id, "music", "music.wav", Buffer.from("music"));
  animation.saveAudio(root, created.id, "sfx", "effect.wav", Buffer.from("effect"));
  const code = `import { Audio } from "remotion"; export const AnimationScene = () => <Audio src="data:audio/wav;base64,AA==" />;`;
  animation.saveCode(root, created.id, code);
  const current = project(root, "animation", created.id).data;
  animation.save(root, created.id, { ...current, mixer: mixerFor(current, {
    music: { volume: 0.5, muted: true, fadeIn: 1, fadeOut: 2 },
    sfx: { volume: 0.2, muted: false, fadeIn: 0.25, fadeOut: 0.75 },
    master: { volume: 0.5, muted: false, fadeIn: 3, fadeOut: 0.5 },
  }) });
  const readPrepared = () => {
    animation.prepare(root, created.id);
    const source = fs.readFileSync(path.join(root, "render-video", "src", "animation-studio", created.id, "project-data.ts"), "utf8");
    const json = source.slice(source.indexOf(" = ") + 3, source.lastIndexOf(";\n"));
    return JSON.parse(json).audio;
  };
  let tracks = readPrepared();
  const music = tracks.find((track) => track.kind === "music");
  const sfx = tracks.find((track) => track.kind === "sfx");
  assert.deepEqual([music.volume, music.muted, music.fadeIn, music.fadeOut], [0.25, true, 3, 2]);
  assert.deepEqual([sfx.volume, sfx.muted, sfx.fadeIn, sfx.fadeOut], [0.1, false, 3, 0.75]);

  const latest = project(root, "animation", created.id).data;
  animation.save(root, created.id, { ...latest, mixer: mixerFor(latest, { master: { muted: true } }) });
  tracks = readPrepared();
  assert(tracks.every((track) => track.muted), "master mute must silence all uploaded categories");
});

test("AUDIO-KIT documents real generated WAV, duplicate-category suppression, and mixer fades", () => {
  const kit = fs.readFileSync(path.join(__dirname, "../kantor/AUDIO-KIT.md"), "utf8");
  assert.match(kit, /data:audio\/wav;base64/);
  assert.match(kit, /project\.audio\?\.some\(a=>a\.kind===k\)/);
  assert.match(kit, /project\.mixer\?\.\[k\]/);
  assert.match(kit, /project\.mixer\?\.master/);
  assert.match(kit, /fadeIn/);
  assert.match(kit, /fadeOut/);
});
