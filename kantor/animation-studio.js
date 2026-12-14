const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { json, write } = require("./versi");

const ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const CHARACTER_ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const AUDIO_EXT = new Set([".wav", ".mp3", ".m4a"]);
const IMAGE_EXT = new Set([".svg", ".png", ".webp", ".jpg", ".jpeg"]);
const MODES = new Set(["video", "motion", "animation"]);
const ANIMATION_MEDIA = new Set(["auto", "2d", "2.5d", "3d"]);
const MAX_CODE = 1024 * 1024;
const MAX_AUDIO = 100 * 1024 * 1024;
const allowedCodeImports = new Set(["react", "react-dom", "remotion", "three", "@remotion/three", "@react-three/fiber"]);

function store(root) { return path.join(root, ".ykantor-v22", "animation-studio"); }
function dataFile(root, id) { return path.join(store(root), id, "project.json"); }
function codeDir(root, id) { return path.join(root, "render-video", "src", "animation-studio", id); }
function publicDir(root, id) { return path.join(root, "render-video", "public", "animation-studio", id); }
function archiveId(value) {
  if (typeof value !== "string" || !ID.test(value)) throw Error("ID proyek Animation Studio tidak sah.");
  return value;
}
function realFile(root, relative) {
  const resolved = path.resolve(root, relative);
  try {
    const actual = fs.realpathSync(resolved);
    const rel = path.relative(root, actual);
    if (rel.startsWith("..") || path.isAbsolute(rel) || actual !== resolved || !fs.statSync(actual).isFile()) return null;
    return actual;
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  }
}
function readProject(root, id) {
  id = archiveId(id);
  const file = dataFile(root, id);
  const dir = path.dirname(file);
  if (!fs.existsSync(file)) return null;
  if (fs.realpathSync(dir) !== dir || fs.realpathSync(file) !== file) return null;
  const p = JSON.parse(fs.readFileSync(file, "utf8"));
  if (p?.schema !== 1 || p.id !== id || p.type !== "animation") return null;
  let migrated = false;
  if (p.creative == null) {
    const theme = p.theme && typeof p.theme.id === "string" ? {
      id: p.theme.id, version: String(p.theme.version ?? p.theme.versi ?? ""),
    } : null;
    p.creative = { mode: theme ? "theme" : "auto", brief: "", theme, medium: "auto" };
    migrated = true;
  }
  if (!p.creative || typeof p.creative !== "object" || Array.isArray(p.creative))
    throw Error("Arah kreatif tersimpan tidak valid.");
  if (!Object.prototype.hasOwnProperty.call(p.creative, "medium")) {
    p.creative.medium = "auto";
    migrated = true;
  }
  if (!ANIMATION_MEDIA.has(p.creative.medium))
    throw Error("Medium animasi tersimpan tidak valid; pilih Otomatis, 2D, 2.5D, atau 3D.");
  if (migrated) write(file, p);
  return p;
}
function slug(value) {
  return String(value || "animasi").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "animasi";
}
function checkText(value, label, max) {
  if (typeof value !== "string" || value.length > max) throw Error(`${label} tidak valid atau terlalu panjang.`);
  return value.trim();
}
function validateFormat(input = {}) {
  const fps = Number(input.fps ?? 30);
  const width = Number(input.width ?? 1080);
  const height = Number(input.height ?? 1920);
  const durationSeconds = Number(input.durationSeconds ?? 12);
  if (![24, 25, 30, 60].includes(fps) || !Number.isInteger(width) || !Number.isInteger(height) ||
      width < 240 || width > 3840 || height < 240 || height > 3840 ||
      !Number.isFinite(durationSeconds) || durationSeconds < 1 || durationSeconds > 600) {
    throw Error("Periksa resolusi (240–3840), FPS (24/25/30/60), dan durasi (1–600 detik).");
  }
  return { width, height, fps, durationSeconds };
}
function validateCharacter(character, ids) {
  if (!character || typeof character !== "object" || !CHARACTER_ID.test(character.id || "") || ids.has(character.id))
    throw Error("ID karakter tidak sah atau ganda.");
  ids.add(character.id);
  const list = (v, key) => {
    if (v == null) return [];
    if (!Array.isArray(v) || v.length > 40 || v.some((x) => typeof x !== "string" || x.length > 80)) throw Error(`Daftar ${key} karakter tidak valid.`);
    return v.map((x) => x.trim()).filter(Boolean);
  };
  const color = character.primaryColor || "#64748b";
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw Error("Warna utama karakter harus berupa warna hex.");
  const pos = character.position || {};
  const scale = Number(character.scale ?? 1);
  const center = character.rotationCenter || {};
  const numberOrDefault = (v, d, min, max) => v == null ? d : Number.isFinite(Number(v)) && Number(v) >= min && Number(v) <= max ? Number(v) : NaN;
  const x = numberOrDefault(pos.x, 0, -10000, 10000), y = numberOrDefault(pos.y, 0, -10000, 10000);
  const cx = numberOrDefault(center.x, 0.5, 0, 1), cy = numberOrDefault(center.y, 0.5, 0, 1);
  if (![x, y, cx, cy].every(Number.isFinite) || !Number.isFinite(scale) || scale < 0.05 || scale > 20) throw Error("Posisi, skala, atau titik rotasi karakter tidak valid.");
  const bodyParts = character.bodyParts == null ? {} : character.bodyParts;
  if (!bodyParts || typeof bodyParts !== "object" || Array.isArray(bodyParts)) throw Error("Metadata bagian tubuh tidak valid.");
  for (const key of ["head", "eyes", "brows", "mouth", "body", "hands", "legs", "accessories"]) {
    const value = bodyParts[key];
    if (value != null && (typeof value !== "string" || value.length > 256)) throw Error(`Referensi bagian tubuh ${key} tidak valid.`);
  }
  return {
    id: character.id, name: checkText(character.name || character.id, "Nama karakter", 100),
    description: checkText(character.description || "", "Deskripsi karakter", 2000),
    primaryColor: color, kind: ["svg", "png", "webp", "react", "procedural"].includes(character.kind) ? character.kind : "procedural",
    assetId: typeof character.assetId === "string" ? character.assetId.slice(0, 100) : null,
    expressions: list(character.expressions, "ekspresi"), poses: list(character.poses, "pose"),
    bodyParts: { ...bodyParts }, rotationCenter: { x: cx, y: cy }, scale, position: { x, y },
    voiceRef: typeof character.voiceRef === "string" ? character.voiceRef.slice(0, 100) : null,
  };
}
function validateDialogue(dialogue, characterIds, duration) {
  if (!Array.isArray(dialogue) || dialogue.length > 500) throw Error("Dialog harus berupa daftar maksimal 500 baris.");
  const seen = new Set();
  return dialogue.map((item, index) => {
    const id = String(item?.id || `dialog-${index + 1}`);
    const characterId = item?.characterId == null || item.characterId === "" ? null : String(item.characterId);
    const text = checkText(item?.text || "", "Teks dialog", 4000);
    const start = Number(item?.start ?? index * 2);
    const end = Number(item?.end ?? Math.min(duration, start + Math.max(1, text.length / 15)));
    if (!CHARACTER_ID.test(id) || seen.has(id) || (characterId && !characterIds.has(characterId)) || !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > duration + 60)
      throw Error(`Waktu, ID, atau karakter dialog ${index + 1} tidak valid.`);
    seen.add(id);
    return { id, characterId, text, start, end,
      expression: typeof item.expression === "string" ? item.expression.slice(0, 80) : null,
      audioRef: typeof item.audioRef === "string" ? item.audioRef.slice(0, 100) : null,
      action: typeof item.action === "string" ? item.action.slice(0, 160) : null };
  });
}
function validateStoryboard(input, duration) {
  if (!Array.isArray(input) || input.length > 300) throw Error("Storyboard harus berupa daftar maksimal 300 scene.");
  return input.map((item, index) => {
    const start = Number(item?.start ?? 0), end = Number(item?.end ?? duration);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > duration + 60) throw Error(`Timing storyboard ${index + 1} tidak valid.`);
    return { id: String(item?.id || `scene-${index + 1}`).slice(0, 64), start, end,
      description: checkText(item?.description || "", "Deskripsi storyboard", 2000),
      camera: checkText(item?.camera || "", "Gerakan kamera", 300) };
  });
}
function resolveTheme(root, selection) {
  if (!selection || !selection.id) return null;
  const themes = json(path.join(root, ".ykantor-v22", "tema.json"), []);
  const theme = themes.find((item) => item.id === selection.id && String(item.versi) === String(selection.version));
  if (!theme || theme.arsip) throw Error("Tema animasi tidak ditemukan atau sedang diarsipkan.");
  if (!Array.isArray(theme.supportedModes) || !theme.supportedModes.includes("animation"))
    throw Error("Kompatibilitas tema belum dinyatakan untuk Animation Studio; pilih tema yang secara eksplisit mendukung animation.");
  return { id: theme.id, version: String(theme.versi), name: theme.nama, supportedModes: theme.supportedModes };
}
function validateCreative(root, value, legacyTheme = null, fallbackMedium = "auto") {
  const input = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const mode = input.mode ?? (legacyTheme ? "theme" : "auto");
  if (!["auto", "theme", "custom"].includes(mode)) throw Error("Arah visual harus Otomatis (AI), Pilih Tema, atau Custom.");
  const brief = checkText(input.brief ?? "", "Arahan Custom", 2000);
  const medium = Object.prototype.hasOwnProperty.call(input, "medium") ? input.medium : (fallbackMedium ?? "auto");
  if (!ANIMATION_MEDIA.has(medium)) throw Error("Medium animasi harus Otomatis, 2D, 2.5D, atau 3D.");
  const rawTheme = Object.prototype.hasOwnProperty.call(input, "theme")
    ? input.theme
    : legacyTheme ? { id: legacyTheme.id, version: legacyTheme.version } : null;
  let selection = null;
  if (rawTheme != null) {
    if (!rawTheme || typeof rawTheme !== "object" || typeof rawTheme.id !== "string" || !rawTheme.id ||
        typeof rawTheme.version !== "string" || !rawTheme.version) throw Error("Pilihan tema tersimpan tidak valid.");
    selection = { id: rawTheme.id, version: rawTheme.version };
  }
  if (mode === "custom" && !brief) throw Error("Isi arahan visual Custom terlebih dahulu.");
  const theme = mode === "theme" ? resolveTheme(root, selection) : null;
  if (mode === "theme" && !theme) throw Error("Pilih tema yang secara eksplisit mendukung Animation Studio.");
  return { mode, brief, theme: selection, medium };
}
function resolveAsset(root, ref) {
  if (!ref || typeof ref !== "object" || typeof ref.id !== "string" || typeof ref.hash !== "string" || !/^[a-f0-9]{64}$/.test(ref.hash)) throw Error("Referensi aset harus berisi ID dan hash SHA-256.");
  const themes = json(path.join(root, ".ykantor-v22", "tema.json"), []);
  const matches = themes.flatMap((theme) => (theme.aset || []).map((asset) => ({ theme, asset })))
    .filter(({ theme, asset }) => asset.id === ref.id && asset.hash === ref.hash &&
      (!ref.themeId || theme.id === ref.themeId) && (!ref.themeVersion || String(theme.versi) === String(ref.themeVersion)));
  if (matches.length !== 1) throw Error(`Aset ${ref.id} tidak ditemukan atau ID-nya ambigu; pilih aset dari katalog tema.`);
  const { theme, asset } = matches[0];
  const ext = path.extname(asset.nama || "").toLowerCase();
  if (!IMAGE_EXT.has(ext) && !AUDIO_EXT.has(ext) && !/\.(woff2?|ttf|otf)$/i.test(ext)) throw Error("Format aset tidak didukung Animation Studio.");
  const normalizedExt = ext === ".jpeg" ? ".jpg" : ext;
  const relative = `aset-v22/${asset.hash}${normalizedExt}`;
  const file = realFile(root, `render-video/public/${relative}`);
  if (!file) throw Error(`File aset ${asset.nama} tidak tersedia pada pustaka.`);
  return { id: asset.id, hash: asset.hash, name: asset.nama, category: asset.tipe || "asset", extension: ext,
    themeId: theme.id, themeVersion: String(theme.versi), url: relative, size: fs.statSync(file).size };
}
function validateProject(root, id, input, prior = {}) {
  const name = checkText(input.name ?? prior.name ?? "", "Nama proyek", 100);
  const title = checkText(input.title ?? prior.title ?? name, "Judul cerita", 200);
  if (!name || !title) throw Error("Nama proyek dan judul cerita wajib diisi.");
  const format = validateFormat({ ...prior.format, ...input.format });
  const script = input.script == null ? prior.script || { text: "", source: "text", storyboard: [] } : input.script;
  if (!script || typeof script !== "object" || Array.isArray(script)) throw Error("Naskah tidak valid.");
  const scriptText = checkText(script.text ?? "", "Naskah", 250000);
  const charactersInput = input.characters ?? prior.characters ?? [];
  if (!Array.isArray(charactersInput) || charactersInput.length > 80) throw Error("Maksimal 80 karakter per proyek.");
  const ids = new Set();
  const characters = charactersInput.map((c) => validateCharacter(c, ids));
  const dialogue = validateDialogue(input.dialogue ?? prior.dialogue ?? [], ids, format.durationSeconds);
  const storyboard = validateStoryboard(script.storyboard ?? prior.script?.storyboard ?? [], format.durationSeconds);
  const assetInput = input.assets ?? prior.assets ?? [];
  if (!Array.isArray(assetInput) || assetInput.length > 100) throw Error("Maksimal 100 referensi aset per proyek.");
  const assetKeys = new Set();
  const assets = assetInput.map((ref) => {
    const asset = resolveAsset(root, ref);
    const key = asset.id + "@" + asset.hash;
    if (assetKeys.has(key)) throw Error("Referensi aset duplikat.");
    assetKeys.add(key);
    return asset;
  });
  for (const character of characters) if (character.assetId && !assets.some((asset) => asset.id === character.assetId))
    throw Error(`Aset karakter ${character.assetId} belum dipilih untuk proyek ini.`);
  const legacyTheme = prior.creative ? null : (input.theme ?? prior.theme);
  const creative = validateCreative(root, input.creative ?? prior.creative, legacyTheme, prior.creative?.medium);
  const theme = creative.mode === "theme" ? resolveTheme(root, creative.theme) : null;
  const request = checkText(input.request ?? prior.request ?? "", "Permintaan khusus", 12000);
  const mixerInput = input.mixer ?? prior.mixer ?? {};
  const channels = {};
  for (const key of ["voice", "dialogue", "music", "sfx", "master"]) {
    const item = mixerInput[key] || {};
    const volume = Number(item.volume ?? 1);
    if (!Number.isFinite(volume) || volume < 0 || volume > 1) throw Error(`Volume mixer ${key} harus 0–1.`);
    channels[key] = { volume, muted: item.muted === true, fadeIn: Math.min(10, Math.max(0, Number(item.fadeIn) || 0)), fadeOut: Math.min(10, Math.max(0, Number(item.fadeOut) || 0)) };
  }
  const audio = Array.isArray(input.audio) ? input.audio : prior.audio || [];
  if (audio.length > 100) throw Error("Maksimal 100 file audio per proyek.");
  for (const item of audio) {
    if (!item || !CHARACTER_ID.test(item.id || "") || !AUDIO_EXT.has(String(item.extension || "").toLowerCase()) || !/^[a-f0-9]{64}$/.test(item.hash || "") || !["voiceover", "dialogue", "music", "sfx"].includes(item.kind)) throw Error("Metadata audio tidak valid.");
    const media = path.join(root, "render-video", "public", "aset-v22", item.hash + item.extension.toLowerCase());
    if (!fs.existsSync(media)) throw Error(`Audio ${item.name} tidak tersedia.`);
  }
  const audioIds = new Set(audio.map((item) => item.id));
  for (const line of dialogue) if (line.audioRef && !audioIds.has(line.audioRef)) throw Error(`Audio dialog ${line.id} tidak ditemukan.`);
  return { schema: 1, type: "animation", id, name, title, format, script: { text: scriptText, source: script.source === "json" ? "json" : "text", storyboard },
    characters, dialogue, assets, audio, theme, creative, mixer: channels, request,
    code: prior.code || { file: null, updatedAt: null, valid: false }, updatedAt: new Date().toISOString() };
}
function create(root, input = {}) {
  const base = slug(input.name || input.title || "animasi");
  let id = base;
  for (let i = 2; fs.existsSync(dataFile(root, id)); i++) id = `${base.slice(0, 32 - String(i).length - 1)}-${i}`;
  fs.mkdirSync(path.dirname(dataFile(root, id)), { recursive: true });
  const project = validateProject(root, id, { ...input, name: input.name || base, title: input.title || input.name || base });
  write(dataFile(root, id), project);
  return project;
}
function createExample(root) {
  const project = create(root, {
    name: "Ruang Kerja Moka", title: "Sapa di Ruang Kerja",
    format: { width: 1080, height: 1920, fps: 30, durationSeconds: 12.5 },
    script: { text: "Moka sedang menyelesaikan pekerjaan. Lumi datang menyapa. Moka menoleh dan mereka berbincang singkat.", source: "text",
      storyboard: [
        { id: "scene-mengetik", start: 0, end: 4.2, description: "Moka mengetik di meja kerja.", camera: "medium shot" },
        { id: "scene-sapa", start: 4.2, end: 8.8, description: "Lumi masuk dan menyapa; Moka menoleh.", camera: "pan lembut ke kanan" },
        { id: "scene-penutup", start: 8.8, end: 12.5, description: "Keduanya tersenyum dan kembali bekerja.", camera: "zoom ringan" },
      ] },
    characters: [
      { id: "moka", name: "Moka", description: "Karakter prosedural berwarna teal yang sedang mengetik.", primaryColor: "#4e8394", kind: "procedural", expressions: ["tenang", "senang"], poses: ["mengetik", "menoleh", "duduk"], bodyParts: { head: "head", eyes: "eyes", mouth: "mouth", body: "body", hands: "hands", legs: "legs" }, rotationCenter: { x: 0.5, y: 0.5 }, scale: 1, position: { x: 0, y: 0 } },
      { id: "lumi", name: "Lumi", description: "Karakter prosedural ungu yang datang menyapa.", primaryColor: "#b88ad6", kind: "procedural", expressions: ["tenang", "senang", "kaget"], poses: ["idle", "menyapa", "berdiri"], bodyParts: { head: "head", eyes: "eyes", mouth: "mouth", body: "body", hands: "hands", legs: "legs" }, rotationCenter: { x: 0.5, y: 0.5 }, scale: 1, position: { x: 0, y: 0 } },
    ],
    dialogue: [
      { id: "dialog-lumi", characterId: "lumi", text: "Hai, Moka! Sudah selesai?", start: 5.1, end: 6.5, expression: "senang" },
      { id: "dialog-moka", characterId: "moka", text: "Hampir. Senang kamu datang!", start: 7.1, end: 8.7, expression: "senang" },
    ], request: "Contoh proyek; seluruh visual karakter adalah SVG orisinal pada kode contoh.",
  });
  const sample = path.join(root, "contoh", "animation-studio", "demo-cerita", "sfx.wav");
  if (!fs.existsSync(sample)) throw Error("Berkas sound effect contoh tidak tersedia.");
  const code = fs.readFileSync(path.join(root, "render-video", "src", "animation-studio", "example", "AnimationProject.tsx"), "utf8");
  saveCode(root, project.id, code);
  const sound = saveAudio(root, project.id, "sfx", "sapaan.wav", fs.readFileSync(sample));
  const saved = readProject(root, project.id);
  saved.audio = saved.audio.map((item) => item.id === sound.id ? { ...item, startSeconds: 5.1, durationSeconds: 0.22, volume: 0.45 } : item);
  write(dataFile(root, project.id), saved);
  return saved;
}
function save(root, id, input) {
  const current = readProject(root, id);
  if (!current) throw Error("Proyek Animation Studio tidak ditemukan.");
  const next = validateProject(root, id, input, current);
  write(dataFile(root, id), next);
  return next;
}
function list(root) {
  const dir = store(root);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((item) => item.isDirectory() && ID.test(item.name))
    .map((item) => readProject(root, item.name)).filter(Boolean).map((p) => ({ id: p.id, name: p.name, title: p.title, updatedAt: p.updatedAt,
      codeReady: !!p.code?.valid, durationSeconds: p.format.durationSeconds, width: p.format.width, height: p.format.height, fps: p.format.fps,
      characterCount: p.characters.length, dialogueCount: p.dialogue.length }));
}
function catalog(root) {
  return json(path.join(root, ".ykantor-v22", "tema.json"), []).flatMap((theme) => (theme.aset || []).map((asset) => {
    const category = asset.kategori || ({ gambar: "illustration", audio: "audio", font: "font" }[asset.tipe] || asset.tipe || "asset");
    return { id: asset.id, hash: asset.hash, name: asset.nama, category, theme: theme.nama,
      themeId: theme.id, themeVersion: String(theme.versi), key: `${asset.id}@${asset.hash}@${theme.id}@${theme.versi}`, archived: !!theme.arsip };
  }));
}
function audioRequested(project) {
  const request = [project?.request, project?.creative?.brief].filter((value) => typeof value === "string").join("\n");
  if (/\b(?:hening|senyap|mute|silent|silence)\b|\b(?:tanpa|no|without)\s+(?:audio|suara|bunyi)\b|\btanpa\s+musik\s*(?:,?\s*(?:dan|&)\s*(?:sfx|efek(?:\s+suara)?))\b/i.test(request)) return false;
  const categories = [
    [/\b(?:musik|music)\b/i, /\b(?:tanpa|jangan(?:\s+pakai)?|no)\s+(?:musik|music)\b/i],
    [/\b(?:sfx|sound\s+effects?|efek(?:\s+suara)?|bunyi)\b/i, /\b(?:tanpa|jangan(?:\s+pakai)?|no)\s+(?:sfx|efek(?:\s+suara)?|bunyi|sound\s+effects?)\b/i],
    [/\b(?:audio|suara|voice(?:-over)?)\b/i, /\b(?:tanpa|jangan(?:\s+pakai)?|no|without)\s+(?:audio|suara|voice(?:-over)?)\b/i],
  ];
  return categories.some(([mention, denial]) => mention.test(request) && !denial.test(request));
}

function containsAudioPlayer(ts, tree) {
  const names = new Set(["audio"]);
  for (const statement of tree.statements) {
    if (!ts.isImportDeclaration(statement) || statement.moduleSpecifier.text !== "remotion") continue;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const element of bindings.elements) {
      if ((element.propertyName?.text || element.name.text) === "Audio") names.add(element.name.text);
    }
  }
  let found = false;
  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName;
      if ((ts.isIdentifier(tag) && names.has(tag.text)) || (ts.isPropertyAccessExpression(tag) && tag.name.text === "Audio")) found = true;
    }
    if (!found) ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

function validateCode(root, source, project) {
  if (typeof source !== "string" || !source.trim() || Buffer.byteLength(source, "utf8") > MAX_CODE) throw Error("Kode harus berukuran 1 byte–1 MiB.");
  const ts = require("../render-video/node_modules/typescript");
  const file = "AnimationProject.tsx";
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (tree.parseDiagnostics?.length) throw Error("Sintaks TSX tidak valid: " + ts.flattenDiagnosticMessageText(tree.parseDiagnostics[0].messageText, " "));
  let sceneExport = false;
  const unsafe = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      const specifier = node.moduleSpecifier.text;
      if (!allowedCodeImports.has(specifier)) unsafe.push(`Import '${specifier}' tidak diizinkan dalam kontrak tunggal.`);
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ["eval", "require", "fetch", "XMLHttpRequest", "WebSocket"].includes(node.expression.text)) unsafe.push(`Pemanggilan ${node.expression.text} tidak diizinkan.`);
    if (ts.isImportCall?.(node)) unsafe.push("Dynamic import tidak didukung.");
    if (ts.isIdentifier(node) && ["process", "global", "__dirname", "__filename"].includes(node.text)) unsafe.push(`Akses ${node.text} tidak diizinkan.`);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  for (const statement of tree.statements) {
    if (ts.isExportAssignment(statement)) sceneExport = true;
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === "AnimationScene" && statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) sceneExport = true;
    if (ts.isVariableStatement(statement) && statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (statement.declarationList.declarations.some((decl) => ts.isIdentifier(decl.name) && decl.name.text === "AnimationScene")) sceneExport = true;
    }
  }
  if (unsafe.length) throw Error([...new Set(unsafe)].slice(0, 4).join(" "));
  if (!sceneExport) throw Error("Kode harus mengekspor komponen React bernama AnimationScene.");
  const emitted = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext }, reportDiagnostics: true });
  const diagnostics = emitted.diagnostics || [];
  const errors = diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error);
  if (errors.length) throw Error("Pemeriksaan TypeScript gagal: " + ts.flattenDiagnosticMessageText(errors[0].messageText, " "));
  const hasProjectTrack = (project?.audio || []).length > 0;
  const audioWarning = audioRequested(project) && !hasProjectTrack && !containsAudioPlayer(ts, tree)
    ? "Permintaan menyebut audio, tetapi pemeriksaan statis tidak menemukan trek proyek atau pemutar Audio di TSX. Ini hanya indikasi; preview/render tetap diizinkan."
    : null;
  return { bytes: Buffer.byteLength(source, "utf8"), warnings: diagnostics.length, audioWarning };
}
function saveCode(root, id, source) {
  const project = readProject(root, id);
  if (!project) throw Error("Proyek Animation Studio tidak ditemukan.");
  const validation = validateCode(root, source, project);
  const dir = codeDir(root, id);
  fs.mkdirSync(dir, { recursive: true });
  if (fs.realpathSync(dir) !== dir) throw Error("Folder kode Animation Studio tidak aman.");
  const file = path.join(dir, "AnimationProject.tsx");
  const tmp = file + ".tmp-" + crypto.randomBytes(6).toString("hex");
  fs.writeFileSync(tmp, source, { flag: "wx" });
  fs.renameSync(tmp, file);
  project.code = { file: "AnimationProject.tsx", updatedAt: new Date().toISOString(), valid: true, bytes: validation.bytes };
  project.updatedAt = new Date().toISOString();
  write(dataFile(root, id), project);
  return { id, validation, code: project.code };
}
function saveAudio(root, id, kind, originalName, bytes, mediaInfo = {}) {
  const project = readProject(root, id);
  if (!project) throw Error("Proyek Animation Studio tidak ditemukan.");
  if (!["voiceover", "dialogue", "music", "sfx"].includes(kind)) throw Error("Kategori audio tidak dikenal.");
  if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > MAX_AUDIO) throw Error("Audio harus berukuran 1 byte–100 MiB.");
  const ext = path.extname(String(originalName || "")).toLowerCase();
  if (!AUDIO_EXT.has(ext)) throw Error("Audio harus WAV, MP3, atau M4A.");
  const hash = crypto.createHash("sha256").update(bytes).digest("hex");
  const normalizedExt = ext === ".m4a" ? ".m4a" : ext;
  const file = path.join(root, "render-video", "public", "aset-v22", hash + normalizedExt);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, bytes, { flag: "wx" });
  const idAudio = `${kind}-${hash.slice(0, 20)}`;
  const item = { id: idAudio, name: path.basename(String(originalName)).replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 100), kind,
    hash, extension: normalizedExt, url: `aset-v22/${hash}${normalizedExt}`, durationSeconds: Number(mediaInfo.durasiDtk) || null,
    volume: 1, muted: false, fadeIn: 0, fadeOut: 0, startSeconds: 0 };
  project.audio = [...project.audio.filter((a) => a.id !== idAudio), item];
  project.updatedAt = new Date().toISOString();
  write(dataFile(root, id), project);
  return item;
}
function prepare(root, id) {
  const project = readProject(root, id);
  if (!project) throw Error("Proyek Animation Studio tidak ditemukan.");
  const file = realFile(root, `render-video/src/animation-studio/${id}/AnimationProject.tsx`);
  if (!file || !project.code?.valid) throw Error("Simpan kode AnimationScene terlebih dahulu sebelum preview atau render.");
  validateCode(root, fs.readFileSync(file, "utf8"), project);
  const dir = codeDir(root, id);
  const assets = Object.fromEntries(project.assets.map((item) => [item.id, { ...item, src: item.url }]));
  const audio = project.audio.map((item) => ({ ...item, src: item.url,
    volume: (item.volume ?? 1) * (project.mixer[item.kind]?.volume ?? 1) * (project.mixer.master?.volume ?? 1),
    muted: item.muted === true || project.mixer[item.kind]?.muted === true || project.mixer.master?.muted === true,
    fadeIn: Math.max(item.fadeIn ?? 0, project.mixer[item.kind]?.fadeIn ?? 0, project.mixer.master?.fadeIn ?? 0),
    fadeOut: Math.max(item.fadeOut ?? 0, project.mixer[item.kind]?.fadeOut ?? 0, project.mixer.master?.fadeOut ?? 0) }));
  const data = { id, title: project.title, name: project.name, format: project.format, story: project.script.text,
    storyboard: project.script.storyboard, characters: project.characters, dialogue: project.dialogue, assets, audio,
    theme: project.theme, creative: project.creative, mixer: project.mixer, request: project.request };
  const serialized = JSON.stringify(data, null, 2).replace(/</g, "\\u003c");
  fs.writeFileSync(path.join(dir, "project-data.ts"), `export const projectData: any = ${serialized};\n`);
  fs.writeFileSync(path.join(dir, "entry.tsx"), [
    'import React from "react";',
    'import { Audio, Composition, Sequence, staticFile, registerRoot } from "remotion";',
    'import { AnimationScene } from "./AnimationProject";',
    'import { projectData } from "./project-data";',
    'const fps = projectData.format.fps;',
    'const durationInFrames = Math.ceil(projectData.format.durationSeconds * fps);',
    'const Scene: React.FC = () => <><AnimationScene project={projectData} />{projectData.audio.map((track: any) => track.muted ? null : <Sequence key={track.id} from={Math.max(0, Math.round((track.startSeconds || 0) * fps))}><Audio src={staticFile(track.src)} volume={(frame: number) => { const seconds = frame / fps; const fadeIn = track.fadeIn > 0 ? Math.min(1, seconds / track.fadeIn) : 1; const remaining = projectData.format.durationSeconds - seconds; const fadeOut = track.fadeOut > 0 ? Math.min(1, remaining / track.fadeOut) : 1; return Math.max(0, track.volume * fadeIn * fadeOut); }} /></Sequence>)}</>;',
    'const Root: React.FC = () => <Composition id="AnimationStudio" component={Scene} durationInFrames={durationInFrames} fps={fps} width={projectData.format.width} height={projectData.format.height} />;',
    'registerRoot(Root);',
    "",
  ].join("\n"));
  return { entry: `src/animation-studio/${id}/entry.tsx`, composition: "AnimationStudio", project };
}
function project(root, id) {
  const data = readProject(root, id);
  if (!data) return null;
  const audio = data.audio.map((item) => ({ nama: item.name, jenis: "audio", kind: item.kind, file: realFile(root, `render-video/public/${item.url}`), durasiDtk: null }));
  const source = audio.find((item) => item.file && item.kind === "voiceover")?.file || null;
  return { dir: path.dirname(dataFile(root, id)), type: "animation", name: id, data, script: { scenes: data.script.storyboard.map((scene) => ({ narasi: scene.description, estimasi_mulai_dtk: scene.start, estimasi_durasi_dtk: scene.end - scene.start })) },
    info: { durasiDtk: data.format.durationSeconds, lebar: data.format.width, tinggi: data.format.height, fps: data.format.fps, adaAudio: audio.length > 0 },
    assets: audio, source, saved: json(path.join(path.dirname(dataFile(root, id)), "transkrip-v2.json"), null) };
}
function redact(text) {
  return String(text).replace(/[A-Za-z]:[\\/]+Users[\\/]+[^\\/"'\r\n]+/gi, "[profil]")
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[rahasia disamarkan]")
    .replace(/(?:gh[pousr]_[a-z0-9]{30,}|github_pat_[a-z0-9_]{30,}|sk-(?:proj-)?[a-z0-9_-]{20,}|AIza[a-z0-9_-]{30,}|AKIA[A-Z0-9]{16})/gi, "[rahasia disamarkan]");
}
function prompt(root, p, options = {}) {
  return require("./project-v2").aiPrompt(root, p, options);
}
function packageEntries(root, p, options = {}) {
  const d = p.data;
  const creativeState = validateCreative(root, d.creative || { mode: d.theme ? "theme" : "auto", brief: "",
    theme: d.theme ? { id: d.theme.id, version: d.theme.version } : null }, d.theme);
  const entries = [];
  const add = (name, input) => entries.push({ name, input: redact(typeof input === "string" ? input : JSON.stringify(input, null, 2) + "\n") });
  const addFile = (source, name, include) => {
    if (!source || !fs.existsSync(source)) return;
    if (include) entries.push({ name, file: source, size: fs.statSync(source).size });
    else entries.push({ name: name + ".omitted.txt", input: `Media tidak disertakan pada paket ringan. Referensi: ${name}\n` });
  };
  const contracts = path.join(root, "render-video", "src", "animation-studio");
  const safeArchiveName = (name) => typeof name === "string" && !!name && !name.startsWith("/") && !name.includes("\\") &&
    !/[\\0-\\x1f]/.test(name) && name.split("/").every((part) => part && part !== "." && part !== "..") &&
    !name.toLowerCase().split("/").some((part) => [".git", "node_modules", ".ssh", "credentials", "secrets"].includes(part) || part.startsWith(".env")) &&
    !/\\.(pem|p12|pfx|key|keystore)$/i.test(name);
  add("metadata-proyek.json", { schema: d.schema, type: d.type, id: d.id, name: d.name, title: d.title, format: d.format, theme: d.theme });
  add("creative.json", { mode: creativeState.mode, brief: creativeState.brief || "", medium: creativeState.medium,
    theme: creativeState.mode === "theme" ? creativeState.theme : null });
  add("permintaan-khusus.txt", d.request || "");
  const packageJson = realFile(root, "render-video/package.json");
  if (packageJson) {
    const pkg = JSON.parse(fs.readFileSync(packageJson, "utf8"));
    add("dependencies.json", { dependencies: pkg.dependencies || {}, devDependencies: pkg.devDependencies || {} });
  }
  add("naskah.json", d.script);
  add("transkrip.json", p.saved || { status: "belum tersedia", segmen: [] });
  if (p.saved) add("transkrip.txt", p.saved.segmen.map((line) => line.teks).join("\\n") + "\\n");
  add("dialog.json", d.dialogue);
  add("storyboard.json", d.script.storyboard);
  add("karakter.json", d.characters);
  add("aset.json", d.assets.map(({ url, ...item }) => ({ ...item, lokasi: url, tersedia: !!realFile(root, `render-video/public/${url}`) })));
  add("audio.json", d.audio.map(({ url, ...item }) => ({ ...item, lokasi: url, tersedia: !!realFile(root, `render-video/public/${url}`), disertakan: options.full === true })));
  add("mixer.json", d.mixer);
  if (creativeState.mode === "theme" && d.theme) {
    add("THEME.md", `Tema aktif: ${d.theme.name}\nID: ${d.theme.id}\nVersi: ${d.theme.version}\nMode kompatibel: ${d.theme.supportedModes.join(", ")}\n\nDokumen tema disertakan sebagai referensi pasif; kode tema tidak dieksekusi.\n`);
  }
  if (d.theme) {
    const selectedTheme = json(path.join(root, ".ykantor-v22", "tema.json"), []).find((theme) => theme.id === d.theme.id && String(theme.versi) === d.theme.version);
    if (selectedTheme && creativeState.mode === "theme") {
      add("tema/theme.json", { id: selectedTheme.id, nama: selectedTheme.nama, versi: selectedTheme.versi, kategori: selectedTheme.kategori,
        supportedModes: selectedTheme.supportedModes || [], modeCompatibility: selectedTheme.modeCompatibility || "unknown" });
      const included = [], missing = [];
      for (const doc of selectedTheme.dokumen || []) {
        if (!doc || !safeArchiveName(doc.lokasi) || doc.lokasi.startsWith("preview/") || !/^[a-f0-9]{64}$/.test(doc.hash || "")) continue;
        const source = realFile(root, `.ykantor-v22/dokumen/${doc.hash}`);
        if (!source) { missing.push(doc.lokasi); continue; }
        if (doc.binary === true && options.full !== true) { included.push({ lokasi: doc.lokasi, hash: doc.hash, binary: true, disertakan: false }); continue; }
        addFile(source, `tema/${doc.lokasi}`, true);
        included.push({ lokasi: doc.lokasi, hash: doc.hash, binary: doc.binary === true, disertakan: true });
      }
      add("tema/dokumen.json", { dokumen: included, tidakTersedia: missing });
      add("tema/aset-pemetaan.json", (selectedTheme.aset || []).map((asset) => ({ id: asset.id, name: asset.nama, category: asset.kategori || asset.tipe,
        hash: asset.hash, selected: d.assets.some((item) => item.id === asset.id && item.hash === asset.hash) })));
    }
  }
  add("ANIMATION-CONTRACT.md", fs.existsSync(path.join(contracts, "ANIMATION-CONTRACT.md")) ? fs.readFileSync(path.join(contracts, "ANIMATION-CONTRACT.md"), "utf8") : "Gunakan ekspor React AnimationScene dengan props project sesuai metadata.");
  add("AUDIO-KIT.md", fs.existsSync(path.join(__dirname, "AUDIO-KIT.md")) ? fs.readFileSync(path.join(__dirname, "AUDIO-KIT.md"), "utf8") : "Untuk suara yang diperlukan, buat Audio yang dapat diputar sesuai mixer dan kontrak proyek.");
  for (const [source, name] of [["contract.ts", "kontrak/contract.ts"], ["example/AnimationProject.tsx", "template/AnimationProject.tsx"], ["example/README.md", "template/README.md"]]) {
    const file = realFile(root, `render-video/src/animation-studio/${source}`);
    if (file) add(name, fs.readFileSync(file, "utf8"));
  }
  const code = realFile(root, `render-video/src/animation-studio/${d.id}/AnimationProject.tsx`);
  if (code) add("kode-terakhir/AnimationProject.tsx", fs.readFileSync(code, "utf8"));
  for (const item of d.assets) addFile(realFile(root, `render-video/public/${item.url}`), `media/aset/${item.id}${item.extension}`, options.full === true);
  for (const item of d.audio) addFile(realFile(root, `render-video/public/${item.url}`), `media/audio/${item.id}${item.extension}`, options.full === true);
  const creativeOptions = { ...options, creative: creativeState };
  const sharedPrompt = prompt(root, p, creativeOptions);
  add("00-BACA-SAYA-DULU.md", sharedPrompt);
  add("PROMPT-AI.md", sharedPrompt);
  add("manifest.json", { version: 1, type: "animation", project: d.id, package: options.full === true ? "complete" : "light",
    creative: { mode: creativeState.mode, brief: creativeState.brief || "", medium: creativeState.medium,
      theme: creativeState.mode === "theme" ? creativeState.theme : null },
    createdAt: new Date().toISOString(), files: entries.map((entry) => entry.name).sort() });
  return entries;
}

module.exports = { create, createExample, save, list, catalog, project, saveCode, validateCode, saveAudio, prepare, prompt, packageEntries, constants: { MAX_CODE, MAX_AUDIO } };
