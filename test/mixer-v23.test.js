const test = require("node:test"),
  assert = require("node:assert/strict");
const path = require("node:path"),
  fs = require("node:fs"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const ts = require("../render-video/node_modules/typescript");
const { outputText } = ts.transpileModule(
  fs.readFileSync(path.join(__dirname, "../render-video/src/mixer.ts"), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.ES2020,
      target: ts.ScriptTarget.ES2020,
    },
  },
);
const maths = import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);
const { history, write } = require("../kantor/versi");
const mixer = require("../kantor/mixer");
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "mix23-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const h = history(root, "uji");
  const put = (file, data) => write(path.join(h.dir, file + ".json"), data);
  const video = path.join(h.dir, "sumber.mp4");
  put("info", { durasiDtk: 4, fps: 25, adaAudio: true });
  fs.writeFileSync(video, "video-a");
  put("audio", { "musik.wav": { durasiDtk: 2 } });
  put("rencana", {
    versi: 1,
    grafis: [],
    audio: [
      { file: "musik.wav", mulai: 0, potongAwal: 0.5, ulang: true },
      { file: "musik.wav", mulai: 2 },
    ],
  });
  const request = (action, body) =>
    mixer.handle({
      action,
      body,
      root,
      name: "uji",
      mode: "edit",
      busy: () => false,
    });
  const ctx = () => mixer.describe(h.dir, "edit");
  return { h, ctx, put, request, video };
}
test("Gain, master, solo bersama, mute dan nol", async (t) => {
  const { gain } = await maths;
  const ctx = fixture(t).ctx(),
    m = ctx.mix;
  m.channels.master.level = 50;
  m.channels.musik.level = 50;
  m.channels.sumber.solo = m.channels.musik.solo = true;
  const runtime = mixer.runtime(ctx, m, "uji");
  assert.equal(gain(runtime, "musik", 0, 0.4), 0.1);
  assert.equal(gain(runtime, "sfx", 0), 0);
  assert.equal(gain(runtime, "sumber", 0, 0), 0);
  m.channels.sumber.mute = true;
  assert.equal(gain(runtime, "sumber", 0), 0);
  assert.equal(gain(runtime, "musik", 0, 1, true), 0);
  m.channels.master.mute = true;
  assert.equal(gain(runtime, "musik", 0), 0);
});
test("Ducking menggabungkan jeda, memulihkan musik, dan memeriksa identitas video", async (t) => {
  const { gain } = await maths;
  const { ctx, put, video, h } = fixture(t);
  assert.match(ctx().reason, /kosong/);
  put("transkrip-v2", {
    sourceHash: mixer.sourceHash(h.dir),
    segmen: [
      { mulai: 1, selesai: 1.2 },
      { mulai: 1.35, selesai: 2 },
    ],
  });
  const c = ctx();
  c.mix.duck.mode = "auto";
  const mix = mixer.runtime(c, c.mix, "uji");
  assert.deepEqual(mix.duck.ranges, [[1, 2]]);
  assert(Math.abs(gain(mix, "musik", 1.3) - 10 ** -0.5) < 1e-8);
  assert.equal(gain(mix, "sfx", 1.3), 1);
  assert.equal(gain(mix, "sumber", 1.3), 1);
  assert.equal(gain(mix, "musik", 2.6), 1);
  assert(gain(mix, "musik", 0.95) < 1);
  fs.writeFileSync(video, "video-b-changed");
  assert.match(ctx().reason, /berubah/);
});
test("Waktu global, seek, fade proporsional dan pengulangan pada 25 serta 30 fps", async (t) => {
  const { clipGain } = await maths;
  const c = fixture(t).ctx(),
    mix = mixer.runtime(c, c.mix, "uji");
  const [a, b] = mix.clips;
  assert.notEqual(a.id, b.id);
  assert.equal(a.selesai, 4);
  assert.equal(a.offset, 0.5);
  b.masuk = 3;
  b.keluar = 1;
  for (const fps of [25, 30]) {
    assert.equal(clipGain(mix, b, 3 * fps, fps), 2 / 3);
    assert.equal(clipGain(mix, b, 4 * fps, fps), 0);
    assert.equal(clipGain(mix, b, 2 * fps, fps), 0);
    assert.equal(clipGain(mix, a, 3 * fps, fps), 1);
    assert.equal(clipGain(mix, { ...b, selesai: 2.01 }, 2 * fps, fps), 0);
  }
});
test("Revisi A, B, pulih C, simpan gagal dan solo tidak persisten", async (t) => {
  const { request, h } = fixture(t);
  const first = await request("load");
  first.mix.channels.sfx.solo = true;
  first.mix.channels.sumber.level = 45;
  const a = await request("save", first);
  await assert.rejects(request("save", first), /Revisi/);
  const second = await request("load");
  assert.equal(second.mix.channels.sfx.solo, undefined);
  second.mix.clips[0].mulai = -1;
  await assert.rejects(request("save", second));
  second.mix.clips[0].mulai = 0;
  second.mix.channels.master.level = NaN;
  await assert.rejects(request("save", second));
  second.mix.channels.master.level = 20;
  const b = await request("save", second);
  const stage = h.dir + "-old";
  h.materialize(a.revision, stage);
  assert.equal(mixer.savedMix(stage, "edit", "uji").channels.master.level, 100);
  assert.equal((await request("load")).revision, b.revision);
  h.publish(stage, "pulih");
  assert.equal((await request("load")).mix.channels.master.level, 100);
  assert.equal(h.list().length, 4);
});
test("Kode lama, kode dengan cut dan MP4 senyap", (t) => {
  const { h, put } = fixture(t);
  fs.mkdirSync(path.join(h.dir, "kode"));
  const file = path.join(h.dir, "kode/EditSaya.tsx");
  fs.writeFileSync(file, "export const EditSaya=()=>null;");
  assert.equal(mixer.contract(h.dir).supported, false);
  fs.writeFileSync(file, 'export const mixerV1="output";');
  put("transkrip-v2", { segmen: [{ mulai: 1, selesai: 2 }] });
  assert.match(mixer.describe(h.dir, "kode").reason, /dipetakan/);
  assert.match(mixer.describe(h.dir, "edit").reason, /simpan ulang/);
  put("info", { durasiDtk: 4, adaAudio: false });
  assert.match(mixer.describe(h.dir, "edit").reason, /senyap/);
});
test("Sample peak FFmpeg untuk senyap, normal dan mendekati batas", async (t) => {
  const { h } = fixture(t);
  for (const level of [0, 0.5, 0.99]) {
    const file = path.join(h.dir, level + ".wav");
    execFileSync(process.env.YKANTOR_FFMPEG || "ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "aevalsrc=" + level + "*sin(2*PI*440*t):d=0.25",
      file,
    ]);
    const { peak } = await mixer.measure(file);
    if (!level) assert.equal(peak, null);
    else assert(Math.abs(peak - 20 * Math.log10(level)) < 0.05);
  }
});
