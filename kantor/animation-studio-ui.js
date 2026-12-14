const HEADERS = { "X-Kantorin": "1" };

export function makeAnimationStudio() {
  const panel = document.createElement("section");
  panel.className = "studio-v2 animation-studio-workbench";
  panel.hidden = true;
  panel.innerHTML = `
    <p class="animation-intro">Animation Studio membuat cerita animasi 2D, 2.5D, atau 3D dari naskah, karakter, dialog, aset, dan kode Remotion. MP4 sumber tidak diperlukan.</p>
    <div class="animation-steps" role="tablist" aria-label="Langkah Animation Studio">
      <button type="button" role="tab" aria-selected="true" tabindex="0" aria-controls="animation-page-project" id="animation-step-project" data-step="project">1 · Proyek</button><button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="animation-page-script" id="animation-step-script" data-step="script">2 · Naskah</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="animation-page-assets" id="animation-step-assets" data-step="assets">3 · Karakter & Aset</button><button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="animation-page-ai" id="animation-step-ai" data-step="ai">4 · Tema & Paket AI</button>
      <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="animation-page-result" id="animation-step-result" data-step="result">5 · Hasil AI</button>
    </div>
    <p data-status role="status"></p>
    <section id="animation-page-project" role="tabpanel" aria-labelledby="animation-step-project" data-page="project">
      <div class="v2-grid"><label>Proyek tersimpan<select data-project><option value="">Pilih proyek</option></select></label><label>Nama proyek<input data-name maxlength="100" placeholder="mis. kisah-kantor" /></label></div>
      <label>Judul cerita<input data-title maxlength="200" placeholder="Judul cerita animasi" /></label>
      <div class="v2-grid"><label>Preset orientasi<select data-preset><option value="portrait">Portrait 1080×1920</option><option value="landscape">Landscape 1920×1080</option><option value="square">Square 1080×1080</option><option value="custom">Custom</option></select></label>
      <label>FPS<select data-fps><option>24</option><option>25</option><option selected>30</option><option>60</option></select></label></div>
      <div class="v2-grid" data-custom hidden><label>Lebar<input type="number" min="240" max="3840" value="1080" data-width /></label><label>Tinggi<input type="number" min="240" max="3840" value="1920" data-height /></label></div>
      <label>Durasi estimasi (detik)<input type="number" min="1" max="600" step="0.1" value="12.5" data-duration /></label>
      <div class="v2-actions"><button type="button" data-new>Buat proyek</button><button type="button" data-example>Buat proyek contoh 12,5 detik</button><button type="button" data-save>Simpan perubahan</button></div>
    </section>
    <section id="animation-page-script" role="tabpanel" aria-labelledby="animation-step-script" data-page="script" hidden>
      <label>Naskah cerita<textarea data-script rows="8" maxlength="250000" placeholder="Tuliskan cerita, suasana dan alur. Tidak perlu upload MP4."></textarea></label>
      <label>Upload TXT / JSON naskah<input data-script-file type="file" accept=".txt,.json,text/plain,application/json" /></label>
      <p class="kecil">JSON boleh berisi text, storyboard, dialogue, dan characters. Estimasi durasi tetap berasal dari proyek jika audio belum tersedia.</p>
      <label>Dialog (JSON, opsional)<textarea data-dialogue rows="6" placeholder='[{"id":"dialog-1","characterId":"moka","text":"Halo","start":1,"end":2}]'></textarea></label>
      <label>Storyboard (JSON, opsional)<textarea data-storyboard rows="5" placeholder='[{"id":"scene-1","start":0,"end":4,"description":"Pembuka","camera":"wide"}]'></textarea></label>
      <label>Transkrip opsional dari Whisper<textarea data-transcript rows="5" readonly placeholder="Transkrip tersimpan akan tampil di sini; proses tidak mengubah naskah otomatis."></textarea></label>
      <div class="v2-actions"><button type="button" data-transcribe>Transkripsi voice-over</button><button type="button" data-save>Simpan naskah</button></div>
    </section>
    <section id="animation-page-assets" role="tabpanel" aria-labelledby="animation-step-assets" data-page="assets" hidden>
      <label>Karakter (JSON metadata, ekspresi/pose/bagian tubuh opsional)<textarea data-characters rows="8" placeholder='[{"id":"moka","name":"Moka","primaryColor":"#4e8394","kind":"procedural","expressions":["tenang"],"poses":["idle"]}]'></textarea></label>
      <label>Kategori aset bersama<select data-asset-category><option value="">Semua kategori</option></select></label>
      <label>Aset pustaka (pilih hanya yang akan dipakai)<select data-assets multiple size="7" aria-label="Aset terpilih"></select></label>
      <p class="kecil">Referensi memakai ID dan SHA-256 dari pustaka bersama; katalog penuh tidak disalin ke proyek.</p>
      <fieldset><legend>Audio opsional</legend><div class="v2-grid"><label>Jenis<select data-audio-kind><option value="voiceover">Voice-over</option><option value="dialogue">Audio dialog</option><option value="music">Musik</option><option value="sfx">Sound effect</option></select></label><label>Tambah audio<input data-audio-file type="file" accept=".wav,.mp3,.m4a,audio/*" /></label></div><div data-audio-list></div></fieldset>
      <div class="v2-grid" data-mixer></div><div class="v2-actions"><button type="button" data-save>Simpan karakter & aset</button></div>
    </section>
    <section id="animation-page-ai" role="tabpanel" aria-labelledby="animation-step-ai" data-page="ai" hidden>
      <label>Arah visual<select data-creative-mode><option value="auto">Otomatis (AI)</option><option value="theme">Pilih Tema</option><option value="custom">Custom</option></select></label>
      <label>Medium animasi<select data-animation-medium><option value="auto">Otomatis</option><option value="2d">2D</option><option value="2.5d">2.5D</option><option value="3d">3D</option></select><span class="kecil">Terpisah dari arah visual. Otomatis mengikuti cerita; 3D memakai ThreeCanvas lokal.</span></label>
      <div data-theme-field hidden><label>Tema animasi<select data-theme><option value="">Pilih tema kompatibel</option></select></label>
      <p data-theme-note class="kecil">Hanya tema yang secara eksplisit mendukung Animation Studio dapat dipakai. Pilihan tersimpan tetap terjaga saat mode lain dipilih.</p></div>
      <label data-brief-field hidden>Arahan visual Custom (wajib)<textarea data-creative-brief rows="3" maxlength="2000" placeholder="Contoh: bentuk geometris datar, palet hangat, gerakan lembut..."></textarea></label>
      <label>Permintaan proyek tambahan (opsional)<textarea data-request rows="4" maxlength="12000" placeholder="Catatan isi, batasan teknis, atau permintaan non-tema..."></textarea></label>
      <div class="v2-actions"><button type="button" data-prompt>Salin Perintah untuk AI</button><button type="button" data-package="light">Paket AI ringan</button><button type="button" data-package="full">Paket AI lengkap</button></div>
      <pre data-prompt-preview hidden></pre>
    </section>
    <section id="animation-page-result" role="tabpanel" aria-labelledby="animation-step-result" data-page="result" hidden>
      <p data-code-state>Kode AI belum disimpan.</p><label>Upload kode TSX hasil AI<input data-code-file type="file" accept=".tsx,.ts,text/plain" /></label>
      <label>Atau tempel kode<textarea data-code rows="10" spellcheck="false" placeholder="Kode harus mengekspor AnimationScene. Lihat kontrak di Paket AI."></textarea></label>
      <div class="v2-actions"><button type="button" data-code-save>Periksa & simpan kode</button><button type="button" data-preview>Preview</button><button type="button" data-render>Render MP4</button></div>
      <p data-preview-link></p><p class="kecil">Kode AnimationScene berjalan lokal hanya setelah Anda meminta preview/render. Impor tema tidak pernah menjalankan kode ZIP.</p>
    </section>`;
  function advancedFields(pageSelector, selectors, title) {
    const page=panel.querySelector(pageSelector), detail=document.createElement("details"), summary=document.createElement("summary");
    detail.className="animation-advanced";summary.textContent=title;detail.append(summary);
    for(const selector of selectors){const field=panel.querySelector(selector)?.closest("label");if(field)detail.append(field);}
    page.insertBefore(detail,page.querySelector(".v2-actions"));
  }
  advancedFields('[data-page="script"]',["[data-dialogue]","[data-storyboard]","[data-transcript]"],"Lanjutan · dialog, storyboard, dan transkrip JSON");
  advancedFields('[data-page="assets"]',["[data-characters]"],"Lanjutan · metadata karakter JSON");
  document.body.append(panel);
  const q = (selector) => panel.querySelector(selector);
  const status = q("[data-status]");
  const mixerKeys = ["voice", "dialogue", "music", "sfx", "master"];
  let state = null, catalog = { themes: [], assets: [] }, timer = null, jobPollBusy = false, changed = false, codeChanged = false, previewStarting = false, previewRequestEpoch = 0, currentStep = "project", selectedAssetKeys = new Set();
  const say = (message, error = false) => { status.textContent = message; status.dataset.error = String(error); };
  async function api(url, options = {}) {
    const readTimeout=(!options.method&&typeof AbortSignal.timeout==="function")?{signal:AbortSignal.timeout(12000)}:{};
    const response = await fetch(url, { cache: "no-store", ...readTimeout, ...options,
      headers: { ...HEADERS, ...(options.body instanceof Blob ? {} : { "Content-Type": "application/json" }), ...(options.headers || {}) } });
    const data = response.headers.get("content-type")?.includes("application/json") ? await response.json() : null;
    if (!response.ok || data?.ok === false) throw Error(data?.pesan || `Permintaan gagal (${response.status}).`);
    return data;
  }
  function switchStep(name) {
    currentStep = name;
    panel.querySelectorAll("[data-page]").forEach((page) => { page.hidden = page.dataset.page !== name; });
    panel.querySelectorAll("[data-step]").forEach((button) => { const selected=button.dataset.step===name; button.setAttribute("aria-selected",String(selected)); button.tabIndex=selected?0:-1; });
    panel.querySelectorAll("[data-yk-primary]").forEach((button) => delete button.dataset.ykPrimary);
    const primary = name === "project" ? (state ? q("[data-page=project] [data-save]") : q("[data-new]")) :
      name === "script" ? q("[data-page=script] [data-save]") : name === "assets" ? q("[data-page=assets] [data-save]") :
      name === "ai" ? q("[data-prompt]") : (state?.code?.valid ? q("[data-preview]") : q("[data-code-save]"));
    if (primary) primary.dataset.ykPrimary = "";
    if (state?.id) window.ykantorRememberProject?.("animation",state.id,name,`animation:${state.id}`);
  }
  function renderCreativeMode() {
    const mode = q("[data-creative-mode]").value;
    q("[data-theme-field]").hidden = mode !== "theme";
    q("[data-brief-field]").hidden = mode !== "custom";
  }
  async function refreshList(keep = true, preferred = "") {
    const result = await api("/api/animation");
    const select = q("[data-project]"), previous = keep ? select.value : preferred;
    select.replaceChildren(new Option("Pilih proyek tersimpan", ""));
    for (const item of result.projects) select.add(new Option(`${item.title || item.name} · ${item.id} · ${item.durationSeconds}s · ${item.width}×${item.height} · ${item.fps} fps · ${item.codeReady ? "kode siap" : "belum ada kode"}`, item.id));
    if (previous && result.projects.some((item) => item.id === previous)) select.value = previous;
    return result.projects;
  }
  let catalogOk=false, panelEpoch=0, loadTicket=0, previewTicket=0;
  const lastKey="ykantor.animation.lastId";
  function remembered(){try{return sessionStorage.getItem(lastKey)}catch{return null}}
  function displayPreview(preview){
    const link=q("[data-preview-link]");
    link.replaceChildren();
    if(!state || preview?.episode!==state.id || preview.jenis!=="animation")return;
    if(preview.status==="menyalakan"){link.textContent="Menyiapkan preview…";return}
    if(preview.status!=="siap"||!preview.url)return;
    const url=new URL(preview.url,location.href);
    if(!["http:","https:"].includes(url.protocol))return;
    url.pathname="/AnimationStudio";
    const a=document.createElement("a");
    a.href=url.href;a.target="ykantor-animation-preview";a.textContent="Buka preview Remotion";
    link.append(a);
  }
  window.addEventListener("ykantor:preview-state",({detail})=>{
    if(panel.hidden||!state)return;
    if(detail?.episode===state.id&&detail?.jenis==="animation"&&detail.status==="siap"&&q("[data-preview-link] a")?.href===new URL("/AnimationStudio",detail.url||location.href).href)return;
    ++previewTicket;
    displayPreview(detail);
  });
  async function reconnectPreview(){
    const ticket=++previewTicket;
    const p=await api("/api/preview");
    if(ticket===previewTicket&&!panel.hidden)displayPreview(p);
  }
  async function load(id, reconnect = true, stepName = "project") {
    const ticket=++loadTicket;
    ++previewTicket;
    ++previewRequestEpoch;
    previewStarting=false;
    q("[data-preview-link]").replaceChildren();
    if (!id) { state = null; changed = false; q("[data-render]").disabled=true; q("[data-preview]").disabled=true; window.ykantorSetProject?.(null); switchStep("project"); return; }
    state = null;
    q("[data-render]").disabled=true; q("[data-preview]").disabled=true;
    const result = await api(`/api/animation/${encodeURIComponent(id)}`);
    if(ticket!==loadTicket||panel.hidden||q("[data-project]").value!==id)return;
    state = result.project;
    state.transcript = result.transcript;
    fill(state);
    changed = false;
    try { sessionStorage.setItem(lastKey,id); } catch {}
    window.ykantorSetProject?.(`animation:${id}`);
    switchStep(["project","script","assets","ai","result"].includes(stepName) ? stepName : "project");
    if(reconnect) await reconnectPreview().catch(()=>{});
  }
  function parseField(selector, fallback) {
    const value = q(selector).value.trim();
    if (!value) return fallback;
    try { return JSON.parse(value); } catch { throw Error(`Format JSON ${selector} tidak valid.`); }
  }
  function collect() {
    const preset = q("[data-preset]").value;
    let width = Number(q("[data-width]").value), height = Number(q("[data-height]").value);
    if (preset === "portrait") [width, height] = [1080, 1920];
    if (preset === "landscape") [width, height] = [1920, 1080];
    if (preset === "square") [width, height] = [1080, 1080];
    const themeValue = q("[data-theme]").value;
    const [themeId, themeVersion] = themeValue ? themeValue.split("@") : [];
    const creativeMode = q("[data-creative-mode]").value;
    const creativeTheme = themeId ? { id: themeId, version: themeVersion } : null;
    const existingAudio = state?.audio || [];
    const assets = [...selectedAssetKeys].map((key) => {
      const asset = catalog.assets.find((item) => item.key === key);
      return asset ? { id: asset.id, hash: asset.hash, themeId: asset.themeId, themeVersion: asset.themeVersion } : null;
    }).filter(Boolean);
    const mixer = Object.fromEntries(mixerKeys.map((key) => {
      const row = q(`[data-mix="${key}"]`);
      return [key, { ...(state?.mixer?.[key] || {}), volume: Number(row?.querySelector("input[type=range]")?.value ?? 100) / 100,
        muted: !!row?.querySelector("input[type=checkbox]")?.checked,
        fadeIn: Number(row?.querySelector("input[data-fade-in]")?.value || 0), fadeOut: Number(row?.querySelector("input[data-fade-out]")?.value || 0) }];
    }));
    return { ...(state || {}), name: q("[data-name]").value.trim(), title: q("[data-title]").value.trim(),
      format: { width, height, fps: Number(q("[data-fps]").value), durationSeconds: Number(q("[data-duration]").value) },
      script: { ...(state?.script || {}), text: q("[data-script]").value, source: state?.script?.source || "text", storyboard: parseField("[data-storyboard]", state?.script?.storyboard || []) },
      dialogue: parseField("[data-dialogue]", state?.dialogue || []), characters: parseField("[data-characters]", state?.characters || []),
      assets, audio: existingAudio, theme: creativeMode === "theme" ? creativeTheme : null,
      creative: { mode: creativeMode, brief: q("[data-creative-brief]").value, theme: creativeTheme, medium: q("[data-animation-medium]").value },
      request: q("[data-request]").value, mixer };
  }
  function fill(project) {
    try{sessionStorage.setItem(lastKey,project.id)}catch{}
    q("[data-project]").value = project.id;
    q("[data-name]").value = project.name;
    q("[data-title]").value = project.title;
    q("[data-fps]").value = String(project.format.fps);
    q("[data-duration]").value = project.format.durationSeconds;
    q("[data-width]").value = project.format.width;
    q("[data-height]").value = project.format.height;
    const preset = project.format.width === 1080 && project.format.height === 1920 ? "portrait" : project.format.width === 1920 && project.format.height === 1080 ? "landscape" : project.format.width === 1080 && project.format.height === 1080 ? "square" : "custom";
    q("[data-preset]").value = preset;
    q("[data-custom]").hidden = preset !== "custom";
    q("[data-script]").value = project.script?.text || "";
    q("[data-transcript]").value = (project.transcript?.segmen || []).map((line) => `${line.mulai.toFixed(2)}-${line.selesai.toFixed(2)} ${line.teks}`).join("\\n");
    q("[data-dialogue]").value = JSON.stringify(project.dialogue || [], null, 2);
    q("[data-storyboard]").value = JSON.stringify(project.script?.storyboard || [], null, 2);
    q("[data-characters]").value = JSON.stringify(project.characters || [], null, 2);
    q("[data-request]").value = project.request || "";
    const creative = project.creative || { mode: project.theme ? "theme" : "auto", brief: "", theme: project.theme ? { id: project.theme.id, version: project.theme.version } : null };
    q("[data-creative-mode]").value = creative.mode || "auto";
    q("[data-animation-medium]").value = ["auto", "2d", "2.5d", "3d"].includes(creative.medium) ? creative.medium : "auto";
    q("[data-creative-brief]").value = creative.brief || "";
    const themeRef = creative.theme || project.theme;
    const theme = themeRef ? `${themeRef.id}@${themeRef.version}` : "";
    const themeSelect = q("[data-theme]");
    if (theme && ![...themeSelect.options].some((option) => option.value === theme)) {
      const option = new Option(`${themeRef.name || themeRef.id} · tidak tersedia/kompatibilitas tidak diketahui`, theme);
      option.disabled = true;
      themeSelect.add(option);
    }
    themeSelect.value = theme;
    renderCreativeMode();
    selectedAssetKeys = new Set((project.assets || []).map((item) => `${item.id}@${item.hash}@${item.themeId}@${item.themeVersion}`));
    for (const option of q("[data-assets]").options) option.selected = selectedAssetKeys.has(option.value);
    for (const key of mixerKeys) {
      const row = q(`[data-mix="${key}"]`);
      if (!row) continue;
      const value = project.mixer?.[key] || {};
      row.querySelector("input[type=range]").value = Math.round((value.volume ?? 1) * 100);
      row.querySelector("input[type=checkbox]").checked = value.muted === true;
      row.querySelector("[data-fade-in]").value = value.fadeIn || 0;
      row.querySelector("[data-fade-out]").value = value.fadeOut || 0;
    }
    renderAudio(project.audio || []);
    q("[data-code-state]").textContent = project.code?.valid ? `Kode AnimationScene tersimpan (${project.code.bytes || ""} byte).` : "Kode AI belum disimpan.";
    q("[data-code]").value = "";
    q("[data-render]").disabled = previewStarting || !project.code?.valid;
    q("[data-preview]").disabled = previewStarting || !project.code?.valid;
    changed = false;
  }
  function renderCatalog() {
    const themeSelect = q("[data-theme]"), oldTheme = themeSelect.value;
    themeSelect.replaceChildren(new Option("Pilih tema kompatibel", ""));
    for (const theme of catalog.themes) {
      const explicit = Array.isArray(theme.supportedModes) && theme.supportedModes.includes("animation");
      const option = new Option(`${theme.name} · ${theme.category}${theme.archived ? " · diarsipkan" : explicit ? "" : " · kompatibilitas belum diketahui"}`, `${theme.id}@${theme.version}`);
      option.disabled = theme.archived || !explicit;
      themeSelect.add(option);
    }
    if ([...themeSelect.options].some((option) => option.value === oldTheme)) themeSelect.value = oldTheme;
    const categories = [...new Set(catalog.assets.filter((item) => !item.archived).map((item) => item.category))].sort();
    const category = q("[data-asset-category]"), oldCategory = category.value;
    category.replaceChildren(new Option("Semua kategori", ""), ...categories.map((name) => new Option(name, name)));
    category.value = categories.includes(oldCategory) ? oldCategory : "";
    drawAssets();
  }
  function drawAssets() {
    const select = q("[data-assets]"), category = q("[data-asset-category]").value;
    select.replaceChildren();
    for (const item of catalog.assets.filter((asset) => !asset.archived && (!category || asset.category === category))) {
      const option = new Option(`${item.name} · ${item.category} · ${item.theme}`, item.key);
      option.selected = selectedAssetKeys.has(item.key);
      select.add(option);
    }
  }
  function drawMixer() {
    const root = q("[data-mixer]");
    root.replaceChildren();
    for (const key of mixerKeys) {
      const field = document.createElement("fieldset"); field.dataset.mix = key;
      const legend = document.createElement("legend"); legend.textContent = ({ voice: "Voice-over", dialogue: "Dialog", music: "Musik", sfx: "Sound effect", master: "Master" })[key];
      const range = document.createElement("input"); range.type = "range"; range.min = "0"; range.max = "100"; range.value = "100"; range.setAttribute("aria-label", `${legend.textContent} volume`);
      const muteLabel = document.createElement("label"); const mute = document.createElement("input"); mute.type = "checkbox"; muteLabel.append(mute, " Mute");
      const fades = document.createElement("div"); fades.className = "v2-grid";
      for (const [name, title] of [["fade-in", "Fade in (detik)"], ["fade-out", "Fade out (detik)"]]) {
        const label = document.createElement("label"); label.textContent = title; const input = document.createElement("input"); input.type = "number"; input.min = "0"; input.max = "10"; input.step = "0.1"; input.value = "0"; input.setAttribute("data-" + name, ""); label.append(input); fades.append(label);
      }
      field.append(legend, range, muteLabel, fades); root.append(field);
    }
  }
  function renderAudio(audio) {
    const root = q("[data-audio-list]"); root.replaceChildren();
    if (!audio.length) { root.textContent = "Belum ada audio proyek."; return; }
    for (const item of audio) { const line = document.createElement("p"); line.textContent = `${item.kind}: ${item.name} · SHA-256 ${item.hash.slice(0, 12)}…`; root.append(line); }
  }
  async function save() {
    if(!catalogOk)throw Error("Tunggu katalog selesai dimuat atau buka kembali panel.");
    if (!state) throw Error("Pilih atau buat proyek terlebih dahulu.");
    const data = collect();
    const transcript = state.transcript;
    const result = await api(`/api/animation/${encodeURIComponent(state.id)}`, { method: "PUT", body: JSON.stringify(data) });
    state = result.project; state.transcript = transcript; fill(state); await refreshList(); window.ykantorRefreshProjects?.(); say("Proyek Animation Studio tersimpan.");
  }
  async function create() {
    if(!catalogOk)throw Error("Tunggu katalog selesai dimuat atau buka kembali panel.");
    const data = collect();
    const result = await api("/api/animation", { method: "POST", body: JSON.stringify(data) });
    state = result.project; await refreshList(false,state.id); q("[data-project]").value=state.id; fill(state); try { sessionStorage.setItem(lastKey,state.id); } catch {} window.ykantorSetProject?.(`animation:${state.id}`); window.ykantorRefreshProjects?.(); say("Proyek baru dibuat. Lanjutkan mengisi naskah dan aset."); switchStep("script");
  }
  async function transcribe() {
    if (!state) throw Error("Pilih proyek terlebih dahulu.");
    await save();
    const endpoint = `/api/v2/animation/${encodeURIComponent(state.id)}`;
    const started = await api(`${endpoint}/generate`, { method: "POST", body: JSON.stringify({ model: "base", bahasa: "id" }) });
    say(started.job?.pesan || "Whisper dimulai.");
    const deadline = Date.now() + 30 * 60 * 1000;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const result = await api(`${endpoint}/transkrip`);
      const job = result.job || {};
      say(`${job.pesan || "Whisper bekerja"} · ${job.persen ?? 0}%`);
      if (job.status === "selesai") {
        state.transcript = result.transkrip;
        q("[data-transcript]").value = (result.transkrip?.segmen || []).map((line) => `${line.mulai.toFixed(2)}-${line.selesai.toFixed(2)} ${line.teks}`).join("\\n");
        say(`Transkrip tersimpan: ${result.transkrip?.segmen?.length || 0} segmen.`);
        return;
      }
      if (["gagal", "batal"].includes(job.status)) throw Error(job.pesan || "Whisper gagal.");
    }
    throw Error("Whisper masih berjalan; status aktual dapat diperiksa kembali nanti.");
  }
  async function copyPrompt() {
    await save();
    const result = await api(`/api/v2/animation/${encodeURIComponent(state.id)}/prompt`, { method: "POST", body: JSON.stringify({ request: q("[data-request]").value, creative: state.creative }) });
    q("[data-prompt-preview]").hidden = false; q("[data-prompt-preview]").textContent = result.prompt;
    await navigator.clipboard.writeText(result.prompt); say("Perintah untuk AI disalin dan sama dengan instruksi dalam Paket AI.");
  }
  async function downloadPackage(kind) {
    await save();
    const result = await api(`/api/v2/animation/${encodeURIComponent(state.id)}/paket`, { method: "POST", body: JSON.stringify({ full: kind === "full", aset: kind === "full", audio: kind === "full", creative: state.creative }) });
    location.href = result.url;
  }
  async function saveCode(source) {
    if (!state) throw Error("Simpan proyek lebih dahulu.");
    const result = await api(`/api/animation/${encodeURIComponent(state.id)}/code`, { method: "PUT", body: source, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    state.code = { valid: true, bytes: result.validation.bytes };
    const audioNote = result.validation.audioWarning ? ` Catatan audio: ${result.validation.audioWarning}` : "";
    q("[data-code-state]").textContent = `Kode AnimationScene tersimpan (${result.validation.bytes} byte). Preview/render siap.${audioNote}`;
    q("[data-render]").disabled=false; q("[data-preview]").disabled=false;
    q("[data-code]").value = source; codeChanged=false; await refreshList(); window.ykantorRefreshProjects?.(); say(`Kode lolos pemeriksaan sintaks dan kontrak. Ini bukan sandbox; jalankan hanya kode yang Anda percaya.${audioNote}`);
  }
  async function addAudio(file) {
    if (!state) throw Error("Buat atau pilih proyek terlebih dahulu.");
    await save();
    const kind = q("[data-audio-kind]").value;
    const result = await api(`/api/animation/${encodeURIComponent(state.id)}/audio?kind=${encodeURIComponent(kind)}&name=${encodeURIComponent(file.name)}`, { method: "PUT", body: file, headers: { "Content-Type": "application/octet-stream" } });
    state.audio = [...(state.audio || []).filter((item) => item.id !== result.audio.id), result.audio];
    renderAudio(state.audio); say(`${file.name} ditambahkan dan dideduplikasi SHA-256.`);
  }
  async function preview() {
    if (previewStarting) { say("Preview sedang disiapkan; tunggu sampai siap."); return; }
    if (!state?.code?.valid) throw Error("Periksa dan simpan kode AnimationScene sebelum preview.");
    if (codeChanged) throw Error("Kode yang diunggah belum disimpan. Klik Periksa & simpan kode terlebih dahulu.");
    const projectId=state.id, epoch=++previewRequestEpoch;
    previewStarting=true;
    q("[data-preview]").disabled=true;
    q("[data-render]").disabled=true;
    try {
      await save();
      if(epoch!==previewRequestEpoch||panel.hidden||state?.id!==projectId)return;
      const result=await api(`/api/animation/${encodeURIComponent(projectId)}/preview`,{method:"POST",body:"{}"});
      let current=result.preview;
      displayPreview(current);
      const deadline=Date.now()+120000;
      while(Date.now()<deadline){
        if(epoch!==previewRequestEpoch||panel.hidden||state?.id!==projectId)return;
        if(current?.episode===projectId&&current.jenis==="animation"&&current.status==="siap"&&current.url){
          displayPreview(current);
          say("Preview siap. Klik Buka preview Remotion di bawah tombol.");
          return;
        }
        if(current?.episode===projectId&&current.jenis==="animation"&&["gagal","mati"].includes(current.status))
          throw Error(current.pesan||"Preview berhenti sebelum siap. Periksa status di Preview & Render.");
        say(current?.status==="mematikan"?"Menunggu preview sebelumnya berhenti…":"Preview Remotion sedang disiapkan…");
        await new Promise(resolve=>setTimeout(resolve,1000));
        current=await api("/api/preview");
        displayPreview(current);
      }
      throw Error("Preview belum siap setelah 2 menit. Periksa status dan log di Preview & Render.");
    } finally {
      if(epoch===previewRequestEpoch){
        previewStarting=false;
        q("[data-preview]").disabled=!state?.code?.valid;
        q("[data-render]").disabled=!state?.code?.valid;
      }
    }
  }
  async function render() {
    if (!state?.code?.valid) throw Error("Periksa dan simpan kode AnimationScene sebelum render.");
    await save();
    await api(`/api/animation/${encodeURIComponent(state.id)}/render`, { method: "POST", body: "{}" });
    say("Render Animation Studio dimulai. Progres aktual tampil di Status Moka dan Preview & Render.");
  }
  async function loadCatalog() { catalog = await api("/api/animation/catalog"); renderCatalog(); }
  async function open() {
    panel.hidden = false;
    panel.inert = true;
    panel.setAttribute("aria-busy","true");
    drawMixer();
    const epoch=++panelEpoch;
    clearInterval(timer);
    const select=q("[data-project]");
    select.disabled=true;
    say("Memuat daftar proyek…");
    let projects;
    const readStatus=api("/api/preview").catch(()=>null);
    catalogOk=false;
    const catalogReady=loadCatalog().then(()=>true,()=>false);
    try {
      projects=await refreshList();
      const preview=await readStatus;
      if(epoch!==panelEpoch)return;
      const recent=window.ykantorLastProject?.();
      const recentId=recent?.kind==="animation"?recent.id:"";
      const id=[select.value,recentId,remembered(),preview?.jenis==="animation"&&["siap","menyalakan"].includes(preview.status)&&preview.episode].find(v=>v&&projects.some(item=>item.id===v));
      if(id&&!changed){
        select.value=id;
        const resumeStep=recent?.kind==="animation"&&recent.id===id?recent.step:"project";
        await load(id,false,resumeStep);
        if(epoch!==panelEpoch)return;
        displayPreview(preview);
        say("Proyek dimuat: "+id);
      }else { state=null; q("[data-render]").disabled=true; q("[data-preview]").disabled=true; window.ykantorSetProject?.(null); displayPreview(preview); say(projects.length?"Pilih proyek tersimpan.":"Belum ada proyek."); }
      const available=await catalogReady;
      if(epoch!==panelEpoch)return;
      catalogOk=available;
      if(!available) say("Katalog belum termuat. Tutup lalu buka panel kembali sebelum mengedit aset.",true);
    }catch(error){
      if(epoch===panelEpoch)say("Gagal memuat. Tutup dan buka panel kembali. "+error.message,true);
      return;
    }finally{if(epoch===panelEpoch){select.disabled=false;panel.inert=false;panel.removeAttribute("aria-busy")}}
    if(epoch!==panelEpoch)return;
    timer = setInterval(async () => {
      if(document.hidden||panel.hidden||jobPollBusy)return;
      jobPollBusy=true;
      try {
        const job = await fetch("/api/job", { cache: "no-store" }).then((response) => response.json());
        if (job.episode && state?.id === job.episode && job.jenis === "animation") say(`Render ${job.status} · ${job.persen || 0}% · ${job.tahap || ""} ${job.pesan || ""}`);
      } catch {} finally { jobPollBusy=false; }
    }, 2500);
  }
  function close() {
    if ((changed||codeChanged) && !confirm("Buang perubahan formulir atau kode yang belum disimpan?")) return false;
    if (!state && (changed||codeChanged)) resetDraft();
    changed=false; codeChanged=false;
    ++panelEpoch;++loadTicket;++previewTicket;++previewRequestEpoch;
    previewStarting=false;
    panel.inert=false;panel.removeAttribute("aria-busy");
    q("[data-project]").disabled=false;
    if (timer) clearInterval(timer); timer = null;
    panel.hidden = true; return true;
  }
  function resetDraft(){
    for(const input of panel.querySelectorAll("input")){if(input.type==="file")input.value="";else if(input.type==="checkbox")input.checked=input.defaultChecked;else input.value=input.defaultValue;}
    for(const textarea of panel.querySelectorAll("textarea"))textarea.value=textarea.defaultValue;
    for(const select of panel.querySelectorAll("select"))select.selectedIndex=0;
    selectedAssetKeys.clear();drawAssets();renderAudio([]);q("[data-code-state]").textContent="Kode AI belum disimpan.";q("[data-render]").disabled=true;q("[data-preview]").disabled=true;switchStep("project");
  }
  panel.querySelectorAll("[data-step]").forEach((button) => button.addEventListener("click", () => switchStep(button.dataset.step)));
  q("[data-preset]").addEventListener("change", () => { q("[data-custom]").hidden = q("[data-preset]").value !== "custom"; changed = true; });
  q("[data-creative-mode]").addEventListener("change", () => { renderCreativeMode(); changed = true; });
  q("[data-project]").addEventListener("change", async () => { try { if ((changed||codeChanged) && !confirm("Buang perubahan yang belum disimpan?")) return; changed = false; codeChanged=false; const wasInert=panel.inert;panel.inert=true;try{await load(q("[data-project]").value);say(state ? "Proyek dimuat." : "Pilih atau buat proyek.");}finally{panel.inert=wasInert;} } catch (error) { say(error.message, true); } });
  q("[data-new]").onclick = () => create().catch((error) => say(error.message, true));
  q("[data-example]").onclick = async () => { try { const result = await api("/api/animation/example", { method: "POST", body: "{}" }); await refreshList(false,result.project.id); q("[data-project]").value=result.project.id; await load(result.project.id); switchStep("result"); say("Contoh 12,5 detik dibuat dengan dua karakter SVG dan SFX."); } catch (error) { say(error.message, true); } };
  panel.querySelectorAll("[data-save]").forEach((button) => button.addEventListener("click", () => save().catch((error) => say(error.message, true))));
  q("[data-script-file]").addEventListener("change", async (event) => { const file = event.target.files?.[0]; if (!file) return; try { const text = await file.text(); if (file.name.toLowerCase().endsWith(".json")) { const json = JSON.parse(text); q("[data-script]").value = json.text || json.story || json.naskah || ""; if (Array.isArray(json.storyboard)) q("[data-storyboard]").value = JSON.stringify(json.storyboard, null, 2); if (Array.isArray(json.dialogue)) q("[data-dialogue]").value = JSON.stringify(json.dialogue, null, 2); if (Array.isArray(json.characters)) q("[data-characters]").value = JSON.stringify(json.characters, null, 2); } else q("[data-script]").value = text; changed = true; say("Naskah dimuat; simpan perubahan untuk menerapkan."); } catch (error) { say(`Naskah gagal dibaca: ${error.message}`, true); } });
  q("[data-asset-category]").addEventListener("change", drawAssets);
  q("[data-assets]").addEventListener("change", () => {
    const visible = new Set([...q("[data-assets]").options].map((option) => option.value));
    selectedAssetKeys = new Set([...selectedAssetKeys].filter((key) => !visible.has(key)));
    for (const option of q("[data-assets]").selectedOptions) selectedAssetKeys.add(option.value);
    changed = true;
  });
  q("[data-audio-file]").addEventListener("change", (event) => { const file = event.target.files?.[0]; if (file) addAudio(file).catch((error) => say(error.message, true)); event.target.value = ""; });
  q("[data-code-file]").addEventListener("change", async (event) => { const file = event.target.files?.[0]; if (file) { q("[data-code]").value = await file.text(); codeChanged = true; } });
  q("[data-code-save]").onclick = () => saveCode(q("[data-code]").value).catch((error) => say(error.message, true));
  q("[data-prompt]").onclick = () => copyPrompt().catch((error) => say(error.message, true));
  q("[data-transcribe]").onclick = () => transcribe().catch((error) => say(error.message, true));
  panel.querySelectorAll("[data-package]").forEach((button) => button.addEventListener("click", () => downloadPackage(button.dataset.package).catch((error) => say(error.message, true))));
  q("[data-preview]").onclick = () => preview().catch((error) => say(error.message, true));
  q("[data-render]").onclick = () => render().catch((error) => say(error.message, true));
  panel.addEventListener("input", (event) => { if(event.target.matches("[data-code]"))codeChanged=true;else changed=true; });
  panel.addEventListener("change", (event) => { if(event.target.matches("[data-code-file]"))codeChanged=true;else if (!event.target.matches("[data-project]")) changed = true; });
  switchStep(currentStep);
  return { panel, open, close };
}
