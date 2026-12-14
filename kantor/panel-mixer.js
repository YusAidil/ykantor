import { projects } from "./studio-v2.js";

const presets = {
  "Talking Head": [100, 18, 35],
  Tutorial: [100, 12, 25],
  Cinematic: [100, 35, 45],
  Netral: [100, 100, 100],
};
const labels = {
  sumber: "Sumber / Narasi",
  musik: "Musik",
  sfx: "SFX",
  master: "Master",
};
export function makeMixer() {
  const el = document.createElement("section");
  el.className = "studio-v2 mixer23";
  el.hidden = true;
  el.innerHTML =
    '<div class="v2-grid"><label>Proyek MP4<select data-project></select></label><label>Mode<select data-mode></select></label></div>' +
    '<p data-info></p><p role="status"></p><div data-body></div>' +
    '<div class="mx-actions" hidden><button data-listen>Dengarkan</button><button data-compare>Bandingkan asli</button><button data-cancel>Batalkan perubahan</button><button data-save>Simpan sebagai versi</button></div>';
  document.body.append(el);
  const get = (q) => el.querySelector(q),
    project = get("[data-project]"),
    mode = get("[data-mode]"),
    body = get("[data-body]"),
    status = get("[role=status]"),
    actions = get(".mx-actions");
  let state,
    mix,
    dirty = false,
    session,
    active = "",
    current = "",
    audio,
    tab,
    busy = false,
    original = false;
  const stop = () => {
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    }
  };
  const message = (text, error = false) => {
    status.textContent = text;
    status.dataset.error = String(error);
  };
  function control(container, tag, text, props = {}) {
    const item = document.createElement(tag);
    item.textContent = text;
    Object.assign(item, props);
    container.append(item);
    return item;
  }
  function button(parent, text, fn) {
    return control(parent, "button", text, { type: "button", onclick: fn });
  }
  function select(parent, title, options, value, fn) {
    const label = control(parent, "label", title);
    const field = control(label, "select", "");
    for (const [key, name] of Object.entries(options))
      field.add(new Option(name, key));
    field.value = value;
    field.onchange = () => fn(field.value);
    return field;
  }
  function mark() {
    dirty = true;
    message("Perubahan belum disimpan.");
  }
  function number(parent, title, obj, key, max, step = "any") {
    const label = control(parent, "label", title);
    const input = control(label, "input", "", {
      type: "number",
      min: 0,
      max,
      step,
      required: true,
      value: obj[key],
    });
    input.oninput = () => {
      obj[key] = input.valueAsNumber;
      mark();
    };
    return input;
  }
  function check(parent, title, obj, key, persistent = true) {
    const label = control(parent, "label", "", { className: "v2-check" });
    const input = control(label, "input", "", {
      type: "checkbox",
      checked: !!obj[key],
    });
    label.append(title);
    input.onchange = () => {
      obj[key] = input.checked;
      if (persistent) mark();
      else message("Solo hanya untuk audisi. Klik Dengarkan.");
    };
  }
  async function call(action, payload = {}) {
    const response = await fetch(
      "/api/mixer/" + active.slice(5) + "/" + current + "/" + action,
      {
        method: "POST",
        headers: { "x-kantorin": "1", "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const result = await response.json();
    if (!response.ok) throw Error(result.pesan);
    return result;
  }
  function closeAudio() {
    stop();
    if (session) void call("close", { session }).catch(() => {});
    session = null;
    if (tab && !tab.closed) tab.close();
    tab = null;
  }
  function allowed() {
    return (
      !busy && (!dirty || confirm("Buang perubahan mixer yang belum disimpan?"))
    );
  }
  function draw() {
    body.replaceChildren();
    const limited = state.code && !state.code.supported;
    get("[data-info]").textContent =
      "Revisi " +
      state.revision.slice(0, 8) +
      " · " +
      (state.code
        ? limited
          ? "Dukungan terbatas. Gunakan contoh/mixer/EditSaya.tsx untuk menghubungkan kanal."
          : "TSX terhubung · " + (state.code.tracks || "Trek diatur kode")
        : "JSON v1 · Mixer terhubung");
    actions.hidden = !!limited;
    if (limited) {
      control(
        body,
        "p",
        "Audio TSX lama dikendalikan kode. Gunakan Preview & Render untuk mendengarkan.",
      );
      return;
    }
    const presetRow = control(body, "div", "", {
      className: "v2-actions mx-presets",
    });
    for (const [name, levels] of Object.entries(presets))
      button(presetRow, name, () => {
        ["sumber", "musik", "sfx"].forEach(
          (k, i) => (mix.channels[k].level = levels[i]),
        );
        mark();
        draw();
      });
    control(body, "p", "100% = ×1 · Solo hanya audisi · Mute diutamakan.");
    for (const [key, title] of Object.entries(labels)) {
      const c = mix.channels[key];
      const row = control(body, "fieldset", "", { className: "mx-channel" });
      control(row, "legend", title);
      if (key === "sumber")
        control(
          row,
          "p",
          state.info.adaAudio
            ? "Audio kamera dan narasi berbagi kanal ini."
            : "MP4 senyap · hanya narasi tambahan tersedia.",
        );
      const grid = control(row, "div", "", { className: "mx-level" });
      const slider = control(grid, "input", "", {
        type: "range",
        min: 0,
        max: 100,
        value: c.level,
      });
      slider.setAttribute("aria-label", title + " persen");
      const n = number(grid, "%", c, "level", 100, 1);
      n.setAttribute("aria-label", title + " angka persen");
      slider.oninput = () => {
        n.value = slider.value;
        c.level = +slider.value;
        mark();
      };
      n.oninput = () => {
        slider.value = n.value;
        c.level = n.valueAsNumber;
        mark();
      };
      const buttons = control(row, "div", "", { className: "v2-actions" });
      check(buttons, "Mute", c, "mute");
      check(buttons, "Solo", c, "solo", false);
      button(buttons, "Reset", () => {
        Object.assign(c, { level: 100, mute: false, solo: false });
        mark();
        draw();
      });
      if (
        key === "sumber" &&
        !state.info.adaAudio &&
        !mix.clips.some((c) => c.kanal === "sumber")
      )
        row.disabled = true;
    }
    const end = state.code?.duration ?? state.info.durasiDtk;
    const d = mix.duck;
    const duck = control(body, "details", "", { open: d.mode !== "off" });
    control(duck, "summary", "Ducking musik");
    const choices = {
      off: "Mati",
      manual: "Interval manual",
      ...(!state.reason ? { auto: "Segmen transkrip" } : {}),
    };
    select(duck, "Turunkan musik saat bicara", choices, d.mode, (value) => {
      d.mode = value;
      mark();
      draw();
    });
    if (state.reason) control(duck, "p", "Otomatis nonaktif · " + state.reason);
    const grid = control(duck, "div", "", { className: "v2-grid" });
    for (const [key, title] of Object.entries({
      db: "Reduksi (dB)",
      attack: "Turun (ms)",
      hold: "Tahan (ms)",
      release: "Pulih (ms)",
    }))
      number(grid, title, d, key, key === "db" ? 60 : 5000, 1);
    if (d.mode === "manual") {
      for (const range of d.manual) {
        const pair = control(duck, "div", "", { className: "v2-grid" });
        number(pair, "Awal output (d)", range, 0, end);
        number(pair, "Akhir (d)", range, 1, end);
        button(pair, "Hapus", () => {
          d.manual = d.manual.filter((x) => x !== range);
          mark();
          draw();
        });
      }
      button(duck, "Tambah interval", () => {
        d.manual.push([0, Math.min(1, end)]);
        mark();
        draw();
      });
    }
    control(body, "h3", "Klip aktif · " + mix.clips.length);
    for (const c of mix.clips) {
      const item = control(body, "details", "", { open: !!c.open });
      item.ontoggle = () => {
        c.open = item.open;
      };
      control(
        item,
        "summary",
        state.sources[c.source].label +
          " · " +
          labels[c.kanal] +
          " · " +
          c.mulai +
          " d",
      );
      select(
        item,
        "Kategori",
        { sumber: "Narasi", musik: "Musik", sfx: "SFX" },
        c.kanal,
        (value) => {
          c.kanal = value;
          mark();
          draw();
        },
      );
      const fields = control(item, "div", "", { className: "v2-grid" });
      for (const [key, title] of Object.entries({
        mulai: "Mulai (d)",
        selesai: "Akhir (d)",
        offset: "Offset (d)",
        volume: "Volume 0–1",
        masuk: "Fade masuk (d)",
        keluar: "Fade keluar (d)",
      })) {
        number(
          fields,
          title,
          c,
          key,
          key === "volume"
            ? 1
            : key === "offset"
              ? state.sources[c.source].duration
              : key === "mulai" || key === "selesai"
                ? end
                : 3600,
        );
      }
      check(item, "Ulang", c, "ulang");
      button(item, "Lepas klip", () => {
        mix.clips = mix.clips.filter((x) => x !== c);
        mark();
        draw();
      });
    }
    const sources = Object.entries(state.sources);
    control(body, "h3", "Bahan tersedia");
    if (!sources.length)
      control(
        body,
        "p",
        "Pasang musik atau SFX di Pustaka aset, atau unggah audio di Edit video MP4.",
      );
    for (const [id, s] of sources) {
      const row = control(body, "div", "", { className: "mx-source" });
      control(
        row,
        "strong",
        s.label + " · " + (s.hash ? "Katalog" : "Unggahan"),
      );
      const buttons = control(row, "div", "", { className: "v2-actions" });
      button(buttons, "Dengar", async () => {
        stop();
        audio = new Audio(
          s.hash
            ? "/api/v22/media/" + s.hash
            : "/api/mixer-audio/" + active.slice(5) + "/" + id.slice(5),
        );
        try {
          await audio.play();
        } catch {
          message("Audio gagal diputar.", true);
        }
      });
      button(buttons, "Stop", stop);
      if (
        state.code?.tracks
          .split(",")
          .map((x) => x.trim())
          .includes(id)
      ) {
        control(row, "p", "Diputar oleh TSX");
        continue;
      }
      for (const kanal of ["musik", "sfx", "sumber"])
        button(
          buttons,
          "+ " + (kanal === "sumber" ? "Narasi" : labels[kanal]),
          () => {
            mix.clips.push({
              id: crypto.randomUUID(),
              source: id,
              kanal,
              mulai: 0,
              selesai: Math.min(
                state.code?.duration ?? state.info.durasiDtk,
                s.duration,
              ),
              offset: 0,
              volume: 1,
              masuk: 0,
              keluar: 0,
              ulang: false,
              open: true,
            });
            mark();
            draw();
          },
        );
    }
    const meter = control(body, "div", "", { className: "mx-source" });
    const result = control(
      meter,
      "p",
      "Ukur hingga 10 detik pertama MP4 render terakhir dari revisi tersimpan.",
    );
    button(meter, "Analisis audio", () =>
      run(async () => {
        if (dirty)
          throw Error("Simpan dan render dahulu untuk mengukur perubahan.");
        const r = await call("meter", { version: state.version });
        result.textContent =
          "0–" +
          r.end +
          " d · " +
          (r.peak === null
            ? "Senyap"
            : "Sample peak " +
              r.peak.toFixed(2) +
              " dBFS" +
              (r.peak >= -1 ? " · Risiko clipping" : ""));
      }),
    );
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    el.inert = true;
    try {
      await fn();
    } catch (e) {
      message(e.message, true);
    } finally {
      busy = false;
      el.inert = false;
    }
  }
  async function load() {
    closeAudio();
    dirty = false;
    original = false;
    get("[data-compare]").textContent = "Bandingkan asli";
    body.replaceChildren();
    actions.hidden = true;
    get("[data-info]").textContent = "";
    active = project.value;
    current = mode.value;
    if (!active || !current)
      return message("Pilih MP4 dengan JSON atau kode tersimpan.");
    window.proyekStudio = active;
    const render = document.getElementById("pilihEpisode");
    const selected = current + ":" + active.slice(5);
    if ([...render.options].some((o) => o.value === selected)) {
      render.value = selected;
      render.dispatchEvent(new Event("change"));
    }
    message("Memuat mixer…");
    state = await call("load");
    mix = structuredClone(state.mix);
    draw();
    message(
      state.warning ||
        (state.saved ? "Tersimpan" : "Pengaturan awal proyek · belum disimpan terpisah"),
    );
  }
  async function modes() {
    const edits = await (await fetch("/edits.json")).json();
    const item = edits.find((x) => "edit/" + x.nama === project.value);
    mode.replaceChildren();
    if (item?.siap) mode.add(new Option("JSON v1", "edit"));
    if (item?.siapKode) mode.add(new Option("EditSaya.tsx", "kode"));
    if (
      item?.siapKode &&
      document.getElementById("pilihEpisode").value === "kode:" + item.nama
    )
      mode.value = "kode";
    await load();
  }
  project.onchange = () => {
    if (!allowed()) {
      project.value = active;
      return;
    }
    void run(modes);
  };
  mode.onchange = () => {
    if (!allowed()) {
      mode.value = current;
      return;
    }
    void run(load);
  };
  async function listen(asli) {
    stop();
    if (!asli && !valid()) return;
    const newTab = !tab || tab.closed;
    if (newTab) tab = window.open("about:blank", "ykantor-mixer");
    message("Menyiapkan Remotion Studio…");
    const r = await call("listen", {
      mix: asli ? state.neutral : mix,
      session,
      version: state.version,
    });
    session = r.session;
    original = asli;
    get("[data-compare]").textContent = asli
      ? "Kembali ke mix"
      : "Bandingkan asli";
    for (let i = 0; i < 80; i++) {
      const p = await (await fetch("/api/preview")).json();
      if (p.mixerSession !== session) break;
      if (p.url) {
        const url =
          p.url + "/" + (current === "kode" ? "EditKode" : "EditVideo");
        if (tab && newTab) tab.location.href = url;
        message(
          (asli ? "Asli" : "Mix") +
            " · Tekan Play di preview. Klik Dengarkan lagi setelah mengubah slider.",
        );
        control(status, "a", " Buka preview", {
          href: url,
          target: "ykantor-mixer",
        });
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw Error("Preview berhenti. Coba Dengarkan lagi.");
  }
  function valid() {
    const bad = [...body.querySelectorAll("input")].find(
      (input) => !input.checkValidity(),
    );
    if (!bad) return true;
    if (bad.closest("details")) bad.closest("details").open = true;
    message("Periksa nilai angka dan batas klip.", true);
    return false;
  }
  get("[data-listen]").onclick = () => run(() => listen(false));
  get("[data-compare]").onclick = () => run(() => listen(!original));
  get("[data-cancel]").onclick = () => run(load);
  get("[data-save]").onclick = () =>
    run(async () => {
      if (!valid() || !confirm("Simpan mixer sebagai versi baru tanpa solo?"))
        return;
      await call("save", { mix, version: state.version });
      await load();
      project.selectedOptions[0].textContent =
        active.slice(5) + " · MP4 · " + state.revision.slice(0, 8);
    });
  el.open = () =>
    run(async () => {
      el.hidden = false;
      await projects(project);
      if (project.value.startsWith("episode/")) project.value = "";
      for (const o of [...project.options])
        if (o.value.startsWith("episode/")) o.remove();
      if (!project.value && project.options.length === 2)
        project.selectedIndex = 1;
      await modes();
    });
  el.close = () => {
    if (!allowed()) return false;
    closeAudio();
    dirty = false;
    el.hidden = true;
    return true;
  };
  return el;
}
