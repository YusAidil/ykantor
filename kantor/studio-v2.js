const presets = {
  tiktok: { atas: 10, kanan: 18, bawah: 23, kiri: 6 },
  reels: { atas: 12, kanan: 18, bawah: 24, kiri: 6 },
  shorts: { atas: 9, kanan: 19, bawah: 21, kiri: 6 },
};
const running = (job) => ["jalan", "membatalkan"].includes(job?.status);

async function api(url, method = "GET", data) {
  const response = await fetch(url, {
    method, cache: "no-store",
    headers: { "x-kantorin": "1", ...(data === undefined ? {} : { "Content-Type": "application/json" }) },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.pesan || "Permintaan gagal.");
  return result;
}

function panel(html) {
  const section = document.createElement("section");
  section.className = "studio-v2";
  section.innerHTML = html + '<p class="v2-status" role="status" aria-live="polite"></p>';
  return section;
}

const status = (section, message, error = false) => {
  const output = section.querySelector(".v2-status");
  output.textContent = message;
  output.dataset.error = String(error);
};

export async function projects(select) {
  const previous = select.value;
  select.disabled=true;
  try {
  const selected = document.getElementById("pilihEpisode").value;
  const formName = document.getElementById("inNamaEdit").value.trim();
  const [edits, episodes] = await Promise.all([api("/edits.json"), api("/episodes.json")]);
  select.replaceChildren(new Option("Pilih proyek", ""));
  for (const edit of edits.filter((item) => item.adaVideo)) {
    select.add(new Option(edit.nama + " · MP4 · " + (edit.revisi?.slice(0,8)||"awal"), "edit/" + edit.nama));
  }
  for (const episode of episodes) select.add(new Option(episode.episode + " · Episode", "episode/" + episode.episode));
  const values = Array.from(select.options, (item) => item.value);
  const current = selected.replace(/^(kode|edit):/, "edit/");
  select.value = [window.proyekStudio, current.includes("/") ? current : "episode/" + current, "edit/" + formName, previous]
    .find((value) => value && values.includes(value)) || "";
  select.dataset.loaded=select.value;
  } finally {select.disabled=false;}
}

export function buatPanelV2() {
  const paket = panel(
    '<p>Unduh konteks proyek untuk melanjutkan edit di AI lain.</p>' +
    '<label>Proyek<select data-project></select></label>' +
    '<fieldset><legend>Sertakan dalam ZIP</legend>' +
    '<label class="v2-check"><input type="checkbox" data-video> Video sumber</label>' +
    '<label class="v2-check"><input type="checkbox" data-audio> Audio sumber, voice-over, dan aset audio</label><label class="v2-check"><input type="checkbox" data-assets> Aset katalog terpilih</label></fieldset>' +
    '<label>Naskah manual untuk paket<textarea rows="3" data-manual placeholder="Opsional. Transkrip proyek yang sudah tersimpan otomatis ikut."></textarea></label>' +
    '<div class="v2-actions"><button type="button" data-copy>Ambil teks dari form edit</button><button type="button" data-export>Export Paket AI</button></div>'
  );
  const safe = panel(
    '<p>Garis bantu mengikuti ukuran komposisi. Preset memakai margin perkiraan. Atur margin custom untuk penempatan khusus.</p>' +
    '<label class="v2-check"><input type="checkbox" data-on> Tampilkan panduan saat preview</label>' +
    '<label>Preset<select data-preset><option value="tiktok">TikTok</option><option value="reels">Instagram Reels</option>' +
    '<option value="shorts">YouTube Shorts</option><option value="custom">Margin custom</option></select></label>' +
    '<div class="v2-grid">' + ["atas", "kanan", "bawah", "kiri"].map((key) =>
      '<label>' + key.charAt(0).toUpperCase() + key.slice(1) + ' (%)<input data-margin="' + key +
      '" type="number" min="0" max="45" step="0.5" required></label>').join("") + '</div>' +
    '<div class="v2-actions"><button type="button" data-safe-save>Terapkan</button><a data-preview target="_blank" rel="noopener" hidden>Buka preview aktif</a></div>'
  );
  const transkrip = panel(
    '<p>Whisper berjalan di laptop. Waktu hasil mengikuti sumber video atau voice-over.</p>' +
    '<label>Proyek<select data-project></select></label><div class="v2-grid">' +
    '<label>Bahasa<select data-language><option value="id">Indonesia</option><option value="auto">Deteksi otomatis</option>' +
    '<option value="en">Inggris</option><option value="ms">Melayu</option></select></label>' +
    '<label>Model<select data-model><option value="tiny">Tiny (ringan)</option><option value="base">Base</option><option value="small">Small</option></select></label></div>' +
    '<div class="v2-actions"><button type="button" data-generate>Buat transkrip otomatis</button><button type="button" data-cancel disabled>Batal</button></div>' +
    '<progress max="100" value="0" aria-label="Progres transkripsi"></progress>' +
    '<div data-segments class="v2-segments"></div>' +
    '<div class="v2-actions"><button type="button" data-add>Tambah segmen</button><button type="button" data-save>Simpan transkrip</button></div>' +
    '<div class="v2-actions" data-download hidden>' + ["txt", "srt", "json"].map((type) =>
      '<a data-format="' + type + '" download>' + type.toUpperCase() + '</a>').join("") + '</div>'
  );

  const parking = document.createElement("div");
  parking.hidden = true;
  parking.append(paket, safe, transkrip);
  document.body.append(parking);

  const packageProject = paket.querySelector("select");
  const manual = paket.querySelector("[data-manual]");
  const manualDrafts=new Map();
  packageProject.onchange = () => {
    manualDrafts.set(packageProject.dataset.loaded,manual.value);
    packageProject.dataset.loaded=packageProject.value;
    window.proyekStudio=packageProject.value;
    manual.value=manualDrafts.get(packageProject.value)||"";
  };
  paket.querySelector("[data-copy]").onclick = () => {
    if (packageProject.value !== "edit/" + document.getElementById("inNamaEdit").value.trim() || !packageProject.value) {
      return status(paket, "Pilih proyek yang sama dengan nama proyek pada form edit.", true);
    }
    manual.value = document.getElementById("inNaskahEdit").value;
  };
  paket.querySelector("[data-export]").onclick = async (event) => {
    if (packageProject.disabled || !packageProject.value) return status(paket, "Pilih proyek terlebih dahulu.", true);
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const reply = await api("/api/v2/" + packageProject.value + "/paket", "POST", {
        video: paket.querySelector("[data-video]").checked, audio: paket.querySelector("[data-audio]").checked, aset: paket.querySelector("[data-assets]").checked, manual: manual.value,
      });
      const link = document.createElement("a");
      link.href = reply.url;
      link.download = "";
      link.click();
      status(paket, "Unduhan ZIP diminta.");
    } catch (error) { status(paket, error.message, true); }
    finally { button.disabled = false; }
  };

  const margins = Array.from(safe.querySelectorAll("[data-margin]"));
  const preset = safe.querySelector("[data-preset]");
  preset.onchange = () => {
    if (presets[preset.value]) for (const input of margins) input.value = presets[preset.value][input.dataset.margin];
  };
  for (const input of margins) input.oninput = () => { preset.value = "custom"; };
  const safeLink = safe.querySelector("[data-preview]");
  async function refreshPreviewLink() {
    const preview = await api("/api/preview");
    safeLink.hidden = !preview.url;
    if (preview.url) safeLink.href = preview.url;
  }
  safe.querySelector("[data-safe-save]").onclick = async () => {
    if (!margins.every((input) => input.reportValidity())) return;
    try {
      await api("/api/v2/safe-zone", "PUT", {
        aktif: safe.querySelector("[data-on]").checked, preset: preset.value,
        margin: Object.fromEntries(margins.map((input) => [input.dataset.margin, Number(input.value)])),
      });
      await refreshPreviewLink();
      status(safe, safeLink.hidden ? "Pengaturan tersimpan. Mulai preview melalui Menu Studio → Render." : "Pengaturan diterapkan pada preview.");
    } catch (error) { status(safe, error.message, true); }
  };

  const select = transkrip.querySelector("select");
  const editor = transkrip.querySelector("[data-segments]");
  const generate = transkrip.querySelector("[data-generate]");
  const cancel = transkrip.querySelector("[data-cancel]");
  const save = transkrip.querySelector("[data-save]");
  const add = transkrip.querySelector("[data-add]");
  const countdown = transkrip.querySelector("progress");
  let visible = false;
  let timer;
  let requestId = 0;
  let activeJob;
  let data = null;
  let hasAudio = false;
  let dirty = false;
  let loading = false;
  function updateControls() {
    const busy = running(activeJob) || loading;
    generate.disabled = !select.value || !hasAudio || busy;
    cancel.disabled = activeJob?.status !== "jalan" || loading;
    add.disabled = save.disabled = !select.value || busy;
    for (const field of editor.querySelectorAll("input, textarea, button")) field.disabled = busy;
    countdown.value = activeJob?.persen ?? 0;
  }
  function segment(item = { mulai: 0, selesai: 1, teks: "" }) {
    const row = document.createElement("div");
    row.className = "v2-segment";
    row.innerHTML = '<div class="v2-grid"><label>Mulai (detik)<input data-start required type="number" min="0" step="0.001"></label>' +
      '<label>Selesai (detik)<input data-end required type="number" min="0" step="0.001"></label></div>' +
      '<label>Teks<textarea data-text rows="2" maxlength="8000"></textarea></label><button type="button" data-remove>Hapus segmen</button>';
    row.querySelector("[data-start]").value = item.mulai;
    row.querySelector("[data-end]").value = item.selesai;
    row.querySelector("[data-text]").value = item.teks;
    row.original = item;
    if (item.perkiraan) row.querySelector("[data-start]").closest("label").append(" (perkiraan)");
    if (item.kata?.length) {
      const detail = document.createElement("details");
      detail.innerHTML = "<summary>Timestamp kata</summary>";
      const text = document.createElement("p");
      text.textContent = item.kata.map((word) => word.teks + " (" + word.mulai + "–" + word.selesai + " dtk)").join(" · ");
      detail.append(text);
      row.append(detail);
    }
    row.oninput = () => { dirty = true; };
    row.querySelector("[data-remove]").onclick = () => { dirty = true; row.remove(); };
    editor.append(row);
  }
  function display(value) {
    data = value;
    dirty = false;
    editor.replaceChildren();
    for (const item of value?.segmen || []) segment(item);
    const downloads = transkrip.querySelector("[data-download]");
    downloads.hidden = !value;
    for (const link of downloads.querySelectorAll("a")) link.href = "/api/v2/" + select.value + "/" + link.dataset.format;
  }
  async function refresh(reset = false) {
    clearTimeout(timer);
    const id = ++requestId;
    if (!select.value) {
      display(null);
      activeJob = null;
      hasAudio = false;
      loading = false;
      updateControls();
      return;
    }
    try {
      const result = await api("/api/v2/" + select.value + "/transkrip");
      if (id !== requestId || !visible) return;
      const finished = running(activeJob) && result.job.status === "selesai";
      activeJob = result.job;
      hasAudio = result.adaAudio;
      if ((reset || finished) && !dirty) display(result.transkrip);
      status(transkrip, activeJob.pesan || (!hasAudio ? "Sumber tidak memiliki audio. Transkrip manual tetap bisa disimpan." : ""), activeJob.status === "gagal");
      if (running(activeJob)) timer = setTimeout(refresh, 900);
    } catch (error) {
      if (id === requestId) {
        status(transkrip, error.message, true);
        if (running(activeJob)) timer = setTimeout(refresh, 1800);
      }
    } finally {
      if (id === requestId) { loading = false; updateControls(); }
    }
  }
  select.onchange = () => {
    if(dirty && !confirm("Buang koreksi transkrip yang belum disimpan?")){
      select.value=select.dataset.loaded;
      return;
    }
    select.dataset.loaded=select.value;
    window.proyekStudio=select.value;
    loading = true;
    display(null);
    updateControls();
    void refresh(true);
  };
  add.onclick = () => { dirty = true; segment(); };
  generate.onclick = async () => {
    if (dirty && !window.confirm("Buat transkrip baru dan buang perubahan yang belum disimpan?")) return;
    const project = select.value;
    const actionId = ++requestId;
    loading = true;
    select.disabled = true;
    updateControls();
    try {
      const result = await api("/api/v2/" + project + "/generate", "POST", {
        bahasa: transkrip.querySelector("[data-language]").value, model: transkrip.querySelector("[data-model]").value,
      });
      if (actionId !== requestId) return;
      dirty = false;
      activeJob = result.job;
      await refresh();
    } catch (error) { if (actionId === requestId) status(transkrip, error.message, true); }
    finally { select.disabled = false; loading = false; updateControls(); }
  };
  cancel.onclick = async () => {
    cancel.disabled = true;
    try { await api("/api/v2/" + select.value + "/batal", "POST"); await refresh(); }
    catch (error) { status(transkrip, error.message, true); updateControls(); }
  };
  save.onclick = async () => {
    if (!Array.from(editor.querySelectorAll("input")).every((input) => input.reportValidity())) return;
    const segments = Array.from(editor.children, (row) => {
      const mulai = Number(row.querySelector("[data-start]").value);
      const selesai = Number(row.querySelector("[data-end]").value);
      const teks = row.querySelector("[data-text]").value.trim();
      const old = row.original;
      const sameTimes = mulai === old.mulai && selesai === old.selesai;
      return { mulai, selesai, teks, ...(sameTimes && old.perkiraan ? { perkiraan: true } : {}),
        ...(sameTimes && teks === old.teks && old.kata ? { kata: old.kata } : {}) };
    });
    const project = select.value;
    const actionId = ++requestId;
    loading = true;
    select.disabled = true;
    updateControls();
    try {
      const result = await api("/api/v2/" + project + "/transkrip", "PUT", { ...data, segmen: segments });
      if (actionId !== requestId) return;
      display(result.transkrip);
      status(transkrip, "Transkrip tersimpan.");
    } catch (error) { if (actionId === requestId) status(transkrip, error.message, true); }
    finally { select.disabled = false; loading = false; updateControls(); }
  };

  return {
    paket, safe, transkrip,
    buka(key) {
      if (key === "paket") {
        const previous = packageProject.value;
        manualDrafts.set(previous,manual.value);
        void projects(packageProject).then(() => {
          manual.value=manualDrafts.get(packageProject.value)||"";
        }).catch((error) => status(paket, error.message, true));
      }
      if (key === "safe") {
        const controls = Array.from(safe.querySelectorAll("input, select, button"));
        for (const control of controls) control.disabled = true;
        void (async () => {
          const settings = await api("/api/v2/safe-zone");
          safe.querySelector("[data-on]").checked = settings.aktif;
          preset.value = settings.preset;
          for (const input of margins) input.value = settings.margin[input.dataset.margin];
          for (const control of controls) control.disabled = false;
          await refreshPreviewLink();
        })().catch((error) => status(safe, error.message, true));
      }
      if (key === "transkrip") {
        visible = true;
        loading = true;
        updateControls();
        if(dirty){
          if(!window.proyekStudio || window.proyekStudio===select.value || !confirm("Pindah proyek dan buang koreksi yang belum disimpan?")){
            loading=false;updateControls();return;
          }
          display(null);
        }
        void projects(select).then(() => { if (visible) return refresh(true); })
          .catch((error) => { loading = false; updateControls(); status(transkrip, error.message, true); });
      }
    },
    tutup(key) {
      if (key === "transkrip") { visible = false; requestId++; clearTimeout(timer); }
    },
  };
}
