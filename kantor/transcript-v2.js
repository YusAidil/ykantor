const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");

const models = ["tiny", "base", "small"];
const languages = ["id", "auto", "en", "ms", "jv", "su"];
const jobs = new Map();

function transcript(value) {
  if (!value || !Array.isArray(value.segmen) || value.segmen.length > 20000) throw new Error("Daftar segmen tidak valid.");
  const interval = (item) => {
    if (!item || !Number.isFinite(item.mulai) || !Number.isFinite(item.selesai) || item.mulai < 0 ||
        item.selesai <= item.mulai || item.selesai > 86400 || typeof item.teks !== "string" ||
        !item.teks.trim() || item.teks.length > 8000) throw new Error("Periksa teks dan timestamp setiap baris.");
    return { mulai: item.mulai, selesai: item.selesai, teks: item.teks.trim() };
  };
  return {
    versi: 1,
    bahasa: languages.includes(value.bahasa) ? value.bahasa : "auto",
    model: models.includes(value.model) ? value.model : null,
    segmen: value.segmen.map((item) => {
      const segment = interval(item);
      if (item.perkiraan === true) segment.perkiraan = true;
      if (Array.isArray(item.kata) && item.kata.length <= 1000) {
        segment.kata = item.kata.map(interval).filter((word) => word.mulai >= segment.mulai && word.selesai <= segment.selesai);
      }
      return segment;
    }).sort((a, b) => a.mulai - b.mulai),
  };
}

function splitSentences(segment, language) {
  const parts = [...new Intl.Segmenter(language === "auto" ? "id" : language, { granularity: "sentence" }).segment(segment.teks)];
  if (parts.length < 2) return [segment];
  let cursor = 0;
  const indexed = [];
  for (const word of segment.kata || []) {
    const offset = segment.teks.indexOf(word.teks, cursor);
    if (offset < 0) break;
    indexed.push({ word, offset });
    cursor = offset + word.teks.length;
  }
  if (indexed.length === segment.kata?.length && parts.every((part) =>
    indexed.some(({ offset }) => offset >= part.index && offset < part.index + part.segment.length))) {
    return parts.map((part) => {
      const kata = indexed.filter(({ offset }) => offset >= part.index && offset < part.index + part.segment.length)
        .map(({ word }) => word);
      return { mulai: kata[0].mulai, selesai: Math.max(...kata.map((word) => word.selesai)), teks: part.segment, kata };
    });
  }
  const elapsed = segment.selesai - segment.mulai;
  return parts.map((part) => ({
    mulai: segment.mulai + elapsed * part.index / segment.teks.length,
    selesai: segment.mulai + elapsed * (part.index + part.segment.length) / segment.teks.length,
    teks: part.segment, perkiraan: true,
  }));
}

function fromWhisper(data, model, language) {
  const result = [];
  for (const segment of data.transcription || []) {
    const { from, to } = segment.offsets || {};
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || !segment.text?.trim() ||
        /^\s*(?:\[[^\]]+\]|\([^)]*\))\s*$/.test(segment.text)) continue;
    const kata = [];
    let current = null;
    for (const token of segment.tokens || []) {
      const offsets = token.offsets;
      if (!offsets || !token.text?.trim() || /^\[.*\]$/.test(token.text.trim()) ||
          !Number.isFinite(offsets.from) || !Number.isFinite(offsets.to) || offsets.to <= offsets.from ||
          offsets.from < from || offsets.to > to) continue;
      if (!current || /^\s/.test(token.text)) {
        current = { mulai: offsets.from / 1000, selesai: offsets.to / 1000, teks: token.text.trim() };
        kata.push(current);
      } else {
        current.teks += token.text;
        current.selesai = Math.max(current.selesai, offsets.to / 1000);
      }
    }
    result.push(...splitSentences({ mulai: from / 1000, selesai: to / 1000, teks: segment.text.trim(),
      ...(kata.length ? { kata } : {}) }, language));
  }
  return transcript({ model, bahasa: data.result?.language || language, segmen: result });
}

function formatTranscript(data, type) {
  const time = (seconds) => {
    const ms = Math.round(seconds * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    return [pad(Math.floor(ms / 3600000)), pad(Math.floor(ms / 60000) % 60), pad(Math.floor(ms / 1000) % 60)].join(":") +
      "," + String(ms % 1000).padStart(3, "0");
  };
  if (type === "json") return JSON.stringify(data, null, 2) + "\n";
  if (type === "txt") return data.segmen.map((s) => s.teks).join("\n") + "\n";
  return data.segmen.map((s, i) => (i + 1) + "\n" + time(s.mulai) + " --> " + time(s.selesai) + "\n" + s.teks + "\n").join("\n");
}

function run(job, command, args, progress, hint) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    job.child = child;
    const update = (chunk) => progress(String(chunk));
    child.stdout.on("data", update);
    child.stderr.on("data", update);
    child.on("error", (error) => reject(new Error(error.code === "ENOENT" ? hint : error.message)));
    child.on("close", (code) => {
      job.child = null;
      if (job.cancelled) reject(new Error("Transkripsi dibatalkan."));
      else if (code === 0) resolve();
      else reject(new Error(command === (process.env.YKANTOR_FFMPEG || "ffmpeg") ?
        "FFmpeg gagal mengekstrak trek audio." : "Whisper gagal. Periksa kecocokan binary, model, dan format audio."));
    });
  });
}

function status(job) {
  if (!job) return { status: "diam", persen: 0 };
  return { status: job.status, persen: job.persen, pesan: job.pesan };
}

function start(key, { source, model, language, modelDir, save }) {
  if (Array.from(jobs.values()).some((job) => job.status === "jalan" || job.status === "membatalkan")) {
    throw new Error("Satu transkripsi sedang berjalan.");
  }
  if (!models.includes(model) || !languages.includes(language)) throw new Error("Model atau bahasa tidak valid.");
  const modelPath = path.join(modelDir, "ggml-" + model + ".bin");
  if (!fs.existsSync(modelPath)) throw new Error("Model ggml-" + model + ".bin belum tersedia. Lihat YKANTOR-V2.md.");
  for (const oldKey of jobs.keys()) if (oldKey !== key) jobs.delete(oldKey);
  const job = { status: "jalan", persen: 0, pesan: "Mengekstrak audio sumber…" };
  jobs.set(key, job);
  void (async () => {
    let temp;
    try {
      temp = await fs.promises.mkdtemp(path.join(os.tmpdir(), "ykantor-transkrip-"));
      if (job.cancelled) throw new Error("Transkripsi dibatalkan.");
      const wav = path.join(temp, "audio.wav");
      const output = path.join(temp, "hasil");
      await run(job, process.env.YKANTOR_FFMPEG || "ffmpeg",
        ["-nostdin", "-v", "error", "-threads", "2", "-i", source, "-map", "0:a:0", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav],
        () => {}, "FFmpeg tidak ditemukan. Tambahkan ke PATH atau set YKANTOR_FFMPEG.");
      if (job.cancelled) throw new Error("Transkripsi dibatalkan.");
      job.pesan = "Whisper sedang mengenali suara…";
      job.persen = 5;
      let progressTail = "";
      await run(job, process.env.YKANTOR_WHISPER || "whisper-cli",
        ["-m", modelPath, "-f", wav, "-l", language, "-t", String(Math.max(1, Math.min(4, os.availableParallelism() - 1))),
          "-ng", "-sow", "-ojf", "-pp", "-of", output], (line) => {
          progressTail = (progressTail + line).slice(-4096);
          for (const match of progressTail.matchAll(/progress\s*=\s*(\d+)%/gi)) {
            job.persen = Math.min(99, Math.max(job.persen, 5 + Math.round(Number(match[1]) * 0.94)));
          }
        }, "whisper-cli tidak ditemukan. Tambahkan ke PATH atau set YKANTOR_WHISPER.");
      const parsed = JSON.parse(await fs.promises.readFile(output + ".json", "utf8"));
      if (job.cancelled) throw new Error("Transkripsi dibatalkan.");
      const data = fromWhisper(parsed, model, language);
      if (!data.segmen.length) throw new Error("Tidak ada ucapan yang berhasil dikenali.");
      save(data);
      Object.assign(job, { status: "selesai", persen: 100, pesan: "Transkrip tersimpan." });
    } catch (error) {
      Object.assign(job, { status: job.cancelled ? "batal" : "gagal", pesan: error.message });
    } finally {
      if (temp) await fs.promises.rm(temp, { recursive: true, force: true }).catch(() => {});
    }
  })();
  return status(job);
}

function stop(key) {
  const job = jobs.get(key);
  if (job?.status === "jalan") {
    job.cancelled = true;
    job.status = "membatalkan";
    job.pesan = "Membatalkan transkripsi…";
    job.child?.kill();
  }
  return status(job);
}

module.exports = { transcript, fromWhisper, formatTranscript, start, stop, status: (key) => status(jobs.get(key)),
  stopAll: () => { for (const key of jobs.keys()) stop(key); } };
