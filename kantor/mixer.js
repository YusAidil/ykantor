const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const exec = promisify(require("node:child_process").execFile);
const { json, write, history, hash } = require("./versi");
const durations = new Map();
const hashes = new Map();
function sourceHash(dir) {
  const file = path.join(dir, "sumber.mp4");
  const stat = fs.statSync(file);
  const key = [stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs].join("/");
  if (hashes.get(file)?.key !== key)
    hashes.set(file, { key, value: hash(file) });
  return hashes.get(file).value;
}
const channels = ["sumber", "musik", "sfx", "master"];
const digest = (value) =>
  crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");

function contract(dir) {
  const file = path.join(dir, "kode/EditSaya.tsx");
  if (!fs.existsSync(file)) return null;
  const ts = require("../render-video/node_modules/typescript");
  const tree = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const values = {};
  for (const node of tree.statements) {
    if (
      !ts.isVariableStatement(node) ||
      !node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    )
      continue;
    for (const decl of node.declarationList.declarations) {
      const key = decl.name.getText();
      if (decl.initializer && ts.isStringLiteral(decl.initializer))
        values[key] = decl.initializer.text;
      if (
        key === "pengaturan" &&
        decl.initializer &&
        ts.isObjectLiteralExpression(decl.initializer)
      ) {
        for (const prop of decl.initializer.properties) {
          if (prop.name?.getText() === "durasiDtk" && prop.initializer) {
            values.duration = ts.isNumericLiteral(prop.initializer)
              ? Number(prop.initializer.text)
              : 3600;
          }
        }
      }
    }
  }
  return {
    duration: values.duration,
    tema: values.temaV1 === "aktif",
    supported: ["linear", "output"].includes(values.mixerV1),
    linear: values.mixerV1 === "linear",
    tracks: values.mixerTracks || "",
  };
}
function describe(dir, mode) {
  const read = (name, fallback) =>
    json(path.join(dir, name + ".json"), fallback);
  const info = read("info");
  if (!info) throw Error("Pilih MP4 yang sudah tersimpan.");
  const code = mode === "kode" ? contract(dir) : null;
  if (code?.tema) {
    const sfx = read("tema", {})?.gaya?.sfx;
    code.tracks = code.tracks
      .split(",")
      .map((t) => (t.trim() === "tema:sfx" ? (sfx ? "aset:" + sfx : "") : t))
      .filter(Boolean)
      .join(",");
  }
  const plan = mode === "edit" ? read("rencana") : null;
  if (!plan && !code)
    throw Error("Simpan rencana JSON atau EditSaya.tsx untuk mode ini.");
  const audio = read("audio", {});
  const assets = read("aset-v22", []).filter((a) => a.tipe === "audio");
  const sources = {};
  for (const [file, item] of Object.entries(audio)) {
    if (/^[a-z0-9_-]+\.(wav|mp3|m4a)$/.test(file))
      sources["file:" + file] = { label: file, duration: item.durasiDtk };
  }
  for (const a of assets)
    sources["aset:" + a.id] = {
      label: a.nama + " · " + a.tema,
      hash: a.hash,
      ext: path.extname(a.nama).toLowerCase(),
    };
  const clips = (plan?.audio || []).map((a, i) => {
    const end = Math.min(a.selesai ?? info.durasiDtk, info.durasiDtk);
    const length = Math.min(
      end - a.mulai,
      a.ulang
        ? Infinity
        : (audio[a.file]?.durasiDtk ?? Infinity) - (a.potongAwal ?? 0),
    );
    return {
      id: "json-" + digest([a.file, a.mulai, i]).slice(0, 16),
      source: "file:" + a.file,
      kanal: /sfx|whoosh|efek/i.test(a.file) ? "sfx" : "musik",
      mulai: a.mulai,
      selesai: end,
      offset: a.potongAwal ?? 0,
      volume: a.volume ?? 1,
      ulang: a.ulang ?? false,
      masuk: Math.min(a.fadeMasuk ?? 0, length / 2),
      keluar: Math.min(a.fadeKeluar ?? 0, length / 2),
    };
  });
  const neutral = {
    channels: Object.fromEntries(
      channels.map((k) => [k, { level: 100, mute: false }]),
    ),
    clips,
    duck: {
      mode: "off",
      db: 10,
      attack: 100,
      hold: 180,
      release: 350,
      manual: [],
    },
  };
  const saved = read("mixer", {})[mode];
  const signature = digest([
    plan?.audio,
    code,
    assets.map((a) => [a.id, a.hash]),
    audio,
  ]);
  const mix = saved ? structuredClone(saved.mix) : structuredClone(neutral);
  if (!saved && (!code || code.supported))
    require("./tema").levels(mix, read("tema", {})?.gaya?.preset);
  let warning = "";
  if (saved && saved.signature !== signature) {
    if (saved.plan !== digest(plan?.audio || [])) {
      mix.clips = [
        ...clips,
        ...mix.clips.filter((c) => !c.id.startsWith("json-")),
      ];
    }
    mix.clips = mix.clips.filter((c) => sources[c.source]);
    warning = "Daftar bahan berubah. Periksa kembali klip sebelum menyimpan.";
  }
  const transcript = read("transkrip-v2", {}).segmen || [];
  const speech = transcript.map((s) => [s.mulai, s.selesai]);
  const source = speech.length ? sourceHash(dir) : null;
  const transcriptSource = read("transkrip-v2", {}).sourceHash;
  const fingerprint = digest([source, info, speech]);

  const reason = !info.adaAudio
    ? "MP4 senyap"
    : !speech.length
      ? "Transkrip kosong"
      : code && !code.linear
        ? "Waktu kode belum dipetakan"
        : !transcriptSource
          ? "Periksa lalu simpan ulang transkrip lama untuk mencocokkan sumber"
          : transcriptSource !== source
            ? "Sumber berubah. Perbarui transkrip"
            : "";
  if (reason && mix.duck.mode === "auto") mix.duck.mode = "off";
  return {
    info,
    code,
    sources,
    mix,
    neutral,
    speech,
    reason,
    warning,
    signature,
    fingerprint,
    source,
    plan: digest(plan?.audio || []),
    saved: !!saved,
  };
}
function number(value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max)
    throw Error("Nilai harus antara " + min + " dan " + max + ".");
  return value;
}
function validate(input, ctx, audition = false) {
  const result = { channels: {}, clips: [] };
  for (const key of channels) {
    const c = input.channels[key];
    result.channels[key] = {
      level: number(c.level, 0, 100),
      mute: c.mute === true,
      ...(audition && c.solo ? { solo: true } : {}),
    };
  }
  const d = input.duck;
  if (
    !["off", "auto", "manual"].includes(d.mode) ||
    !Array.isArray(d.manual) ||
    d.manual.length > 2000
  )
    throw Error("Periksa pengaturan ducking.");
  if (d.mode === "auto" && ctx.reason) throw Error(ctx.reason);
  const max = ctx.code?.duration ?? ctx.info.durasiDtk;
  const manual = d.manual.map(([start, end]) => {
    if (end <= start) throw Error("Akhir interval harus sesudah awal.");
    return [number(start, 0, max), number(end, 0, max)];
  });
  result.duck = {
    mode: d.mode,
    manual,
    db: number(d.db, 0, 60),
    attack: number(d.attack, 0, 5000),
    hold: number(d.hold, 0, 5000),
    release: number(d.release, 0, 5000),
  };
  const ids = new Set();
  if (!Array.isArray(input.clips) || input.clips.length > 100)
    throw Error("Maksimal 100 klip.");
  for (const c of input.clips) {
    const src = ctx.sources[c.source];
    if (
      !src ||
      !Object.hasOwn(ctx.sources, c.source) ||
      !["musik", "sfx", "sumber"].includes(c.kanal) ||
      typeof c.id !== "string" ||
      !/^[\w-]{1,80}$/.test(c.id) ||
      ids.has(c.id)
    )
      throw Error("ID, bahan atau kanal klip tidak valid.");
    ids.add(c.id);
    if (
      ctx.code &&
      (!ctx.code.supported ||
        ctx.code.tracks.split(",").some((t) => t.trim() === c.source))
    )
      throw Error("Klip ini dikendalikan kode.");
    const mulai = number(c.mulai, 0, max),
      selesai = number(c.selesai, 0, max),
      offset = number(c.offset, 0, 86400);
    if (selesai <= mulai || offset >= src.duration)
      throw Error("Periksa rentang atau offset klip " + src.label);
    result.clips.push({
      id: c.id,
      source: c.source,
      kanal: c.kanal,
      mulai,
      selesai,
      offset,
      duration: src.duration ?? c.duration,
      volume: number(c.volume, 0, 1),
      masuk: number(c.masuk, 0, 3600),
      keluar: number(c.keluar, 0, 3600),
      ulang: c.ulang === true,
    });
  }
  return result;
}
function runtime(ctx, mix, name) {
  const d = mix.duck;
  const ranges = [];
  const input =
    d.mode === "auto" && !ctx.reason
      ? ctx.speech
      : d.mode === "manual"
        ? d.manual
        : [];
  for (const [start, end] of [...input].sort((a, b) => a[0] - b[0])) {
    const last = ranges.at(-1);
    if (last && start <= last[1] + (d.attack + d.hold) / 1000)
      last[1] = Math.max(end, last[1]);
    else ranges.push([start, end]);
  }
  const clips = mix.clips.map((c) => {
    const s = ctx.sources[c.source];
    if (!s) throw Error("Pasang kembali " + c.source);
    const src = s.hash
      ? "aset-v22/" + s.hash + s.ext
      : "video-edit/" + name + "/audio/" + c.source.slice(5);
    const length = s.duration ?? c.duration;
    return {
      ...c,
      src,
      selesai:
        c.ulang || !length
          ? c.selesai
          : Math.min(c.selesai, c.mulai + length - c.offset),
    };
  });
  return { ...mix, duck: { ...d, ranges }, clips };
}
function savedMix(dir, mode, name) {
  if (!json(path.join(dir, "mixer.json"), {})[mode]) {
    const preset = json(path.join(dir, "tema.json"), {})?.gaya?.preset;
    if (!preset || preset === "Pertahankan") return undefined;
  }
  const ctx = describe(dir, mode);
  if (ctx.code && !ctx.code.supported) return undefined;
  return runtime(ctx, validate(ctx.mix, ctx), name);
}
async function measure(file) {
  const probe = await exec(
    process.env.YKANTOR_FFPROBE || "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "a:0",
      "-show_entries",
      "stream=codec_type:format=duration",
      "-of",
      "json",
      file,
    ],
    { windowsHide: true },
  );
  const meta = JSON.parse(probe.stdout);
  if (!meta.streams.length)
    return { peak: null, end: Math.min(10, Number(meta.format.duration)) };
  const { stderr } = await exec(
    process.env.YKANTOR_FFMPEG || "ffmpeg",
    [
      "-nostdin",
      "-hide_banner",
      "-i",
      file,
      "-t",
      "10",
      "-vn",
      "-af",
      "astats=metadata=0:reset=0",
      "-f",
      "null",
      "-",
    ],
    { windowsHide: true, timeout: 30000 },
  );
  const value = [...stderr.matchAll(/Peak level dB:\s*(-?inf|[-\d.]+)/gi)].at(
    -1,
  )?.[1];
  if (!value) throw Error("Level tidak terbaca.");
  const duration = stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return {
    peak: Number.isFinite(+value) ? +value : null,
    end: duration
      ? Math.min(
          10,
          +duration[1] * 3600 + duration[2] * 60 + Number(duration[3]),
        )
      : 10,
  };
}
async function handle({
  root,
  name,
  mode,
  action,
  body,
  busy,
  listen,
  analysis,
}) {
  const h = history(root, name);
  if (busy()) throw Error("Tunggu proses proyek selesai.");
  const ctx = describe(h.dir, mode);
  const revision = h.list().at(-1)?.id || "awal";
  const version = digest([revision, ctx.signature, ctx.fingerprint, ctx.mix]);
  for (const s of Object.values(ctx.sources).filter((s) => s.hash)) {
    if (durations.has(s.hash)) {
      s.duration = durations.get(s.hash);
      continue;
    }
    const file = path.join(
      root,
      "render-video/public/aset-v22",
      s.hash + s.ext,
    );
    const { stdout } = await exec(
      process.env.YKANTOR_FFPROBE || "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "csv=p=0",
        file,
      ],
      { windowsHide: true },
    );
    s.duration = number(Number(stdout), 0, 86400);
    durations.set(s.hash, s.duration);
  }
  if (busy() || (h.list().at(-1)?.id || "awal") !== revision)
    throw Error("Proyek berubah. Buka ulang mixer.");
  if (action === "load") return { ...ctx, revision, version };
  if (version !== body.version)
    throw Error("Revisi berubah. Muat ulang Mixer Audio.");
  if (action === "meter") return analysis(revision);
  const mix = validate(body.mix, ctx, action === "listen");
  if (
    action === "save" &&
    mix.duck.mode === "manual" &&
    !mix.duck.manual.length
  )
    throw Error("Tambahkan interval manual.");
  if (action === "listen") return listen(runtime(ctx, mix, name));
  if (ctx.code && !ctx.code.supported)
    throw Error("Adaptasi kode dengan kontrak mixerV1 dahulu.");
  const file = path.join(h.dir, "mixer.json");
  const old = json(file, null);
  h.capture("Versi awal");
  const { signature, fingerprint, plan, source } = ctx;
  write(file, {
    ...old,
    versi: 1,
    [mode]: { signature, fingerprint, plan, source, mix },
  });
  try {
    return { revision: h.capture("Mixer Audio · " + mode, true).id };
  } catch (error) {
    if (old) write(file, old);
    else fs.rmSync(file, { force: true });
    throw error;
  }
}
module.exports = {
  sourceHash,
  describe,
  contract,
  validate,
  runtime,
  savedMix,
  measure,
  handle,
};
