import { projects } from "./studio-v2.js";
export function makeThemes() {
  const panel = document.createElement("section");
  panel.className = "studio-v2 themes";
  panel.hidden = true;
  document.body.append(panel);
  panel.innerHTML =
    '<label>Proyek MP4<select data-project></select></label><p data-active></p><p role="status"></p><div data-filters><div class="v2-actions"><button data-detach hidden>Lepas tema</button><button data-demo>Pasang Studio Default</button><button data-import>Impor ZIP</button><input type="file" accept=".zip" hidden></div><input type="search" placeholder="Cari tema atau kategori" aria-label="Cari tema"><div class="v2-grid"><select aria-label="Kategori" data-category></select><select aria-label="Jenis proyek" data-mode><option value="">Semua jenis</option><option value="video">Video Editing</option><option value="motion">Motion Graphics</option><option value="animation">Animation Studio</option></select><select aria-label="Koleksi" data-view><option value="">Koleksi aktif</option><option>Favorit</option><option>Arsip</option></select></div></div><div data-gallery></div><div data-editor hidden></div>';
  const q = (s) => panel.querySelector(s),
    project = q("[data-project]"),
    gallery = q("[data-gallery]"),
    editor = q("[data-editor]"),
    status = q("[role=status]"),
    filters = q("[data-filters]"),
    category = q("[data-category]"),
    mode = q("[data-mode]"),
    view = q("[data-view]"),
    search = q("[type=search]");
  let data,
    dirty = false,
    busy = false,
    active = "";
  const fav = new Set(
    JSON.parse(localStorage.getItem("ykantor.favorit") || "[]"),
  );
  const key = (t) => t.id + "@" + t.versi;
  function el(parent, tag, text, cls) {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    parent.append(n);
    return n;
  }
  function btn(p, text, fn, cls) {
    const b = el(p, "button", text, cls);
    b.onclick = () => run(fn);
    return b;
  }
  function msg(text, error = false) {
    status.textContent = text;
    status.dataset.error = String(error);
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    panel.inert = true;
    try {
      await fn();
    } catch (e) {
      msg(e.message, true);
      status.scrollIntoView({ block: "nearest" });
    } finally {
      busy = false;
      panel.inert = false;
    }
  }
  const viewer = document.createElement("dialog");
  viewer.className = "studio-v2 theme-viewer";
  const viewerHead = document.createElement("header");
  const viewerTitle = document.createElement("h2");
  const viewerClose = document.createElement("button");
  viewerClose.type = "button";
  viewerClose.textContent = "Tutup";
  viewerHead.append(viewerTitle, viewerClose);
  const viewerBody = document.createElement("div");
  const viewerActions = document.createElement("div");
  viewer.append(viewerHead, viewerBody, viewerActions);
  const hostDialog = document.querySelector(".studio3d dialog");
  (hostDialog || document.body).append(viewer);
  viewerClose.onclick = () => { if (viewer.open) viewer.close("cancel"); };

  function rowText(parent, label, value) {
    const row = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = label + ": ";
    row.append(strong, document.createTextNode(value));
    parent.append(row);
  }

  function listFiles(parent, title, files, rejected = false) {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = title + " (" + files.length + ")";
    details.append(summary);
    const list = document.createElement("ul");
    for (const file of files) {
      const item = document.createElement("li");
      const location = typeof file === "string" ? file : file.lokasi;
      item.textContent = rejected && typeof file === "object"
        ? location + " — " + (file.alasan || "ditolak")
        : location + (typeof file === "object" && file.jenis ? " — " + file.jenis : "");
      list.append(item);
    }
    details.append(list);
    parent.append(details);
  }

  function report(title, accepted, rejected, confirmText = "") {
    return new Promise((resolve) => {
      viewerTitle.textContent = title;
      viewerBody.replaceChildren();
      viewerActions.replaceChildren();
      listFiles(viewerBody, "Diterima", accepted || []);
      listFiles(viewerBody, "Ditolak", rejected || [], true);
      const cancel = () => resolve(false);
      viewer.addEventListener("close", cancel, { once: true });
      if (confirmText) {
        const confirmButton = document.createElement("button");
        confirmButton.type = "button";
        confirmButton.className = "utama";
        confirmButton.textContent = confirmText;
        confirmButton.onclick = () => { viewer.removeEventListener("close", cancel); viewer.close("confirm"); resolve(true); };
        viewerActions.append(confirmButton);
      }
      viewer.showModal();
    });
  }

  function profile(theme) {
    const docs = theme.dokumen || [];
    const paths = docs.map((doc) => String(doc.lokasi || "").toLowerCase().split("/"));
    const has = (fn) => paths.some(fn);
    const skill = theme.skill?.terdeteksi ?? has((parts) => ["skill.md", "panduan-ai.md"].includes(parts.at(-1)));
    const rules = theme.skill?.aturan ?? has((parts) => parts.slice(0, -1).some((part) => ["aturan", "rules", "references", "reference"].includes(part)));
    const examples = theme.skill?.contoh ?? has((parts) => parts.slice(0, -1).some((part) => ["contoh", "examples", "example"].includes(part)));
    const template = theme.skill?.template ?? has((parts) => parts.slice(0, -1).some((part) => ["template", "templates"].includes(part)) || parts.at(-1) === "editsaya.tsx");
    const kind = skill ? docs.length && theme.aset.length ? "Tema lengkap dengan skill" : "Skill editing tanpa aset" : "Paket aset tanpa skill";
    return { skill, rules, examples, template, kind, complete: skill && rules && template };
  }

  async function viewDocuments(theme, filter, title) {
    const docs = (theme.dokumen || []).filter((item) => !item.binary && filter(item.lokasi));
    viewerTitle.textContent = title;
    viewerBody.replaceChildren();
    viewerActions.replaceChildren();
    if (!docs.length) rowText(viewerBody, "Status", "Belum ada dokumen ini pada tema. Impor ulang ZIP sumber untuk memulihkannya.");
    for (const doc of docs) {
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      const content = document.createElement("pre");
      summary.textContent = doc.lokasi;
      details.append(summary, content);
      details.addEventListener("toggle", async () => {
        if (!details.open || details.dataset.loaded) return;
        details.dataset.loaded = "true";
        try {
          const response = await fetch("/api/v22/doc/" + doc.hash, { cache: "no-store" });
          if (!response.ok) throw Error("Dokumen tidak dapat dibaca.");
          content.textContent = await response.text();
        } catch (error) { content.textContent = error.message; }
      });
      viewerBody.append(details);
    }
    viewer.showModal();
  }

  async function api(action, body) {
    const r = await fetch(
      "/api/v22/" + action,
      body === undefined
        ? { cache: "no-store" }
        : {
            method: "POST",
            headers: { "x-kantorin": "1" },
            body: body instanceof Blob ? body : JSON.stringify(body),
          },
    );
    if (r.ok && action === "export") return r.blob();
    const j = await r.json();
    if (!r.ok || !j.ok) throw Error(j.pesan || "Operasi gagal");
    return j;
  }
  function allowed() {
    return !dirty || confirm("Buang pengaturan tema yang belum diterapkan?");
  }
  function grid() {
    gallery.replaceChildren();
    editor.replaceChildren();
    editor.hidden = true;
    gallery.hidden = filters.hidden = false;
    dirty = false;
    const matches = data.themes.filter(
      (t) =>
        !!t.arsip === (view.value === "Arsip") &&
        (view.value !== "Favorit" || fav.has(key(t))) &&
        (!category.value || category.value === (t.kategori || "Lainnya")) &&
        (!mode.value || (Array.isArray(t.supportedModes) && t.supportedModes.includes(mode.value))) &&
        [t.nama, t.kategori, t.deskripsi, t.id]
          .join(" ")
          .toLowerCase()
          .includes(search.value.trim().toLowerCase()),
    );
    if (!matches.length)
      el(
        gallery,
        "p",
        data.themes.length
          ? "Tidak ada tema yang cocok."
          : "Pasang Studio Default atau impor ZIP untuk memulai.",
      );
    for (const t of matches) {
      const card = el(gallery, "article"),
        id = { id: t.id, versi: t.versi },
        docs = t.dokumen || [];
      const video = docs.find((d) => d.lokasi.endsWith(".mp4")),
        cover = docs.find(
          (d) => d.lokasi.startsWith("preview/") && !d.lokasi.endsWith(".mp4"),
        ),
        image = t.aset.find((a) => a.tipe === "gambar");
      const src = cover
        ? "/api/v22/thumbnail/" + cover.hash
        : image
          ? "/api/v22/media/" + image.hash
          : "";
      const hero = el(
        card,
        video ? "video" : src ? "img" : "div",
        null,
        "th-cover",
      );
      if (video) {
        hero.controls = true;
        hero.preload = "none";
        hero.poster = src;
        hero.src = "/api/v22/thumbnail/" + video.hash;
      } else if (src) {
        hero.src = src;
        hero.alt = t.nama;
        hero.loading = "lazy";
      } else hero.textContent = t.nama.slice(0, 1);
      const block = el(card, "div", null, "th-info");
      const state = profile(t);
      const top = el(block, "div", null, "th-row");
      el(top, "small", (t.kategori || "Aset") + " · v" + t.versi);
      const star = btn(
        top,
        fav.has(key(t)) ? "★" : "☆",
        () => {
          fav.has(key(t)) ? fav.delete(key(t)) : fav.add(key(t));
          localStorage.setItem("ykantor.favorit", JSON.stringify([...fav]));
          grid();
        },
        "th-star",
      );
      star.setAttribute("aria-label", "Favorit " + t.nama);
      el(block, "h3", t.nama);
      el(block, "p", t.deskripsi || "Tanpa deskripsi.");
      el(block, "p", "Paket: " + state.kind + " · " + t.aset.length + " aset · " + docs.length + " dokumen");
      el(block, "p", "Skill: " + (state.skill ? "terdeteksi" : "belum ada") +
        " · Aturan: " + (state.rules ? "ada" : "belum ada") +
        " · Template: " + (state.template ? "ada" : "belum ada") +
        " · Kelengkapan: " + (state.complete ? "lengkap" : state.skill ? "sebagian" : "paket aset saja"));
      if (!state.skill && Array.isArray(t.ditolak) && t.ditolak.length)
        el(block, "p", "Dokumen pernah dilewati. Impor ulang ZIP sumber untuk memulihkannya.");
      if (!t.arsip) btn(block, "Terapkan tema", () => edit(t), "th-go");
      const more = el(block, "details");
      el(more, "summary", "Kelola tema");
      const actions = el(more, "div", null, "v2-actions");
      btn(actions, "Lihat isi skill", () => viewDocuments(t,
        (name) => /(^|\/)(SKILL\.md|Panduan-AI\.md|PROMPT\.(txt|md))$/i.test(name), "Dokumen skill: " + t.nama));
      btn(actions, "Lihat aturan", () => viewDocuments(t,
        (name) => /(^|\/)(aturan|rules|references?)\//i.test(name), "Aturan editing: " + t.nama));
      btn(actions, "Periksa kelengkapan", () => report("Kelengkapan tema: " + t.nama,
        [...docs.map((doc) => ({ lokasi: doc.lokasi, jenis: doc.jenis || "dokumen" })), ...t.aset.map((asset) => ({ lokasi: asset.lokasi || asset.nama, jenis: "aset " + asset.tipe }))],
        t.berkas?.ditolak || t.ditolak || []));
      const reimportInput = document.createElement("input");
      reimportInput.type = "file";
      reimportInput.accept = ".zip";
      reimportInput.hidden = true;
      actions.append(reimportInput);
      btn(actions, "Impor ulang / perbarui tema", () => reimportInput.click());
      reimportInput.onchange = () => {
        const selectedFile = reimportInput.files[0];
        reimportInput.value = "";
        if (selectedFile) run(async () => install(await api("inspect", selectedFile), id));
      };
      btn(actions, "Ekspor ZIP", async () => {
        const a = document.createElement("a");
        a.download = t.id + ".zip";
        a.href = URL.createObjectURL(await api("export", id));
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      });
      btn(actions, "Duplikasi", () => copy(t));
      btn(actions, t.arsip ? "Pulihkan" : "Arsipkan", async () => {
        await api("archive", { ...id, arsip: !t.arsip });
        await refresh();
      });
    }
  }
  async function copy(t, override) {
    const nama = prompt("Nama tema baru", t.nama + " Salinan");
    if (!nama) return;
    await api("duplicate" + (active ? "/" + active : ""), {
      id: t.id,
      versi: t.versi,
      nama,
      override,
    });
    view.value = category.value = search.value = "";
    await refresh();
    msg("Tema baru disimpan.");
  }
  function edit(t, reset = false) {
    gallery.querySelectorAll("video").forEach((v) => v.pause());
    filters.hidden = gallery.hidden = true;
    editor.hidden = false;
    editor.replaceChildren();
    const pool = [
      ...t.aset,
      ...data.selected.filter((a) => !t.aset.some((b) => b.id === a.id)),
    ];
    const current = data.current && key(data.current) === key(t);
    const g = {
      ...data.defaults,
      ...t.gaya,
      ...(current && !reset ? data.current.override : {}),
    };
    const row = el(editor, "div", null, "th-row");
    el(row, "h3", t.nama);
    btn(row, "Galeri", () => {
      if (allowed()) grid();
    });
    const preview = el(editor, "div", null, "th-sample"),
      sample = el(preview, "span", "Contoh subtitle");
    function update() {
      const bg = pool.find((a) => a.id === g.background);
      preview.style.backgroundColor = g.utama;
      preview.style.backgroundImage = bg
        ? 'url("/api/v22/media/' + bg.hash + '")'
        : "none";
      sample.style.cssText = "";
      Object.assign(sample.style, {
        fontFamily: g.font,
        fontSize: Math.min(38, g.ukuran * 0.42) + "px",
        background: g.subtitle === "Kotak" ? g.utama : "transparent",
        color: g.sekunder,
        borderBottom: g.subtitle === "Garis" ? "3px solid " + g.aksen : "none",
      });
    }
    el(
      editor,
      "p",
      "Untuk memakai font, latar atau suara tema lain, hubungkan dahulu lewat Pustaka aset.",
    );
    const form = el(editor, "div", null, "v2-grid");
    const assets = (type) =>
      pool.filter((a) => a.tipe === type).map((a) => a.id);
    for (const [k, title, kind] of [
      ["utama", "Utama", "color"],
      ["sekunder", "Sekunder", "color"],
      ["aksen", "Aksen", "color"],
      [
        "font",
        "Font",
        [
          "Arial",
          "Georgia",
          "Verdana",
          "Courier New",
          "Tahoma",
          ...assets("font"),
        ],
      ],
      ["ukuran", "Ukuran teks", "number"],
      ["background", "Latar", ["", ...assets("gambar")]],
      ["subtitle", "Subtitle", ["Kotak", "Polos", "Garis"]],
      ["animasi", "Intensitas (%)", "number"],
      ["transisi", "Transisi", ["Geser", "Pudar", "Tanpa"]],
      ["sfx", "Efek suara", ["", ...assets("audio")]],
      [
        "preset",
        "Preset mixer",
        ["Pertahankan", "Tutorial", "Talking Head", "Cinematic", "Netral"],
      ],
    ]) {
      const label = el(form, "label", title),
        input = el(label, Array.isArray(kind) ? "select" : "input");
      input.name = k;
      if (Array.isArray(kind)) {
        for (const v of kind) input.add(new Option(v || "Tanpa", v));
      } else input.type = kind;
      if (kind === "number") {
        input.min = k === "ukuran" ? 10 : 0;
        input.max = k === "ukuran" ? 220 : 100;
        input.required = true;
      }
      input.value = g[k];
      input.oninput = () => {
        g[k] = kind === "number" ? input.valueAsNumber : input.value;
        dirty = true;
        update();
      };
    }
    update();
    el(
      editor,
      "p",
      "Preset mengatur level sumber, musik dan SFX untuk mode yang mendukung mixer. Pilih Pertahankan agar level tetap.",
    );
    const actions = el(editor, "div", null, "v2-actions");
    btn(actions, "Reset", () => {
      edit(t, true);
      dirty = true;
    });
    btn(actions, "Simpan sebagai tema baru", () => copy(t, g));
    btn(
      actions,
      "Terapkan Tema",
      async () => {
        if (!active) throw Error("Pilih proyek MP4 dahulu.");
        if (
          ![...form.querySelectorAll("input")].every((n) => n.reportValidity())
        )
          return;
        if (
          !confirm(
            "Terapkan " +
              t.nama +
              " ke " +
              active +
              " dan buat versi baru? Kode yang ada tetap disimpan.",
          )
        )
          return;
        await api("apply/" + active, {
          id: t.id,
          versi: t.versi,
          override: g,
          revision: data.versions.at(-1)?.id,
        });
        window.proyekStudio = "edit/" + active;
        await refresh();
        msg("Tema diterapkan sebagai versi baru.");
        status.scrollIntoView({ block: "nearest" });
      },
      "th-go",
    );
  }
  async function refresh() {
    const name = project.value.slice(5);
    const result = await api("list" + (name ? "/" + name : ""));
    active = name;
    if (active && result.versions.length)
      project.selectedOptions[0].textContent =
        active + " · MP4 · " + result.versions.at(-1).id.slice(0, 8);
    data = result;
    const prev = category.value;
    category.replaceChildren(new Option("Semua kategori", ""));
    for (const v of new Set(data.themes.map((t) => t.kategori || "Lainnya")))
      category.add(new Option(v, v));
    category.value = prev;
    if (category.selectedIndex < 0) category.selectedIndex = 0;
    q("[data-detach]").hidden = !data.current;
    q("[data-active]").textContent = active
      ? (data.current
          ? data.current.nama + " · v" + data.current.versi
          : "Tanpa tema") +
        " · " +
        (data.support
          ? "TSX terhubung"
          : "Dukungan visual terbatas. Gunakan template tema untuk TSX. JSON dan kode lama tetap utuh.")
      : "Pilih proyek untuk menerapkan tema.";
    msg("");
    grid();
  }
  async function install(r, update = null) {
    if (r.konflik && !update) {
      await report("Versi tema bertabrakan", r.diterima, r.ditolak);
      throw Error("Versi ini sudah ada dengan isi berbeda. Pilih Impor ulang / perbarui tema pada kartu yang sesuai.");
    }
    const accepted = r.diterima || [];
    const rejected = r.ditolak || [];
    const confirmText = accepted.length ? (update ? "Perbarui tema" : "Impor tema") : "";
    const details = await report(
      (update ? "Perbarui " + r.nama + " dari ZIP" : "Periksa paket " + r.nama) +
        " · " + r.jumlahAset + " aset · " + r.jumlahDokumen + " dokumen · " + rejected.length + " ditolak",
      accepted, rejected, confirmText,
    );
    if (!accepted.length) throw Error("Tidak ada file aman yang dapat diimpor. Periksa daftar file yang ditolak.");
    if (!details) return;
    await api("import", { token: r.token, update });
    view.value = category.value = search.value = "";
    await refresh();
    msg(update ? "Tema diperbarui. Aset, pengaturan proyek, mixer, dan riwayat lama dipertahankan." : "Tema masuk ke koleksi.");
  }
  q("[data-demo]").onclick = () =>
    run(async () => install(await api("demo", {})));
  const file = q("[type=file]");
  q("[data-import]").onclick = () => file.click();
  file.onchange = () =>
    run(async () => {
      const f = file.files[0];
      file.value = "";
      if (f) await install(await api("inspect", f));
    });
  search.oninput = category.onchange = mode.onchange = view.onchange = grid;
  q("[data-detach]").onclick = () =>
    run(async () => {
      if (
        !active ||
        !confirm(
          "Lepas tema dari " +
            active +
            "? Kode, aset terpasang dan pengaturan mixer tersimpan tetap ada.",
        )
      )
        return;
      await api("detach/" + active, { revision: data.versions.at(-1)?.id });
      await refresh();
    });
  project.onchange = () =>
    run(async () => {
      try {
        if (allowed()) await refresh();
      } finally {
        project.value = active ? "edit/" + active : "";
      }
    });
  panel.open = () =>
    run(async () => {
      panel.hidden = false;
      mode.value = ["video", "motion", "animation"].includes(window.ykantorProjectMode) ? window.ykantorProjectMode : "";
      await projects(project);
      for (const o of [...project.options])
        if (o.value.startsWith("episode/")) o.remove();
      await refresh();
    });
  panel.close = () => {
    if (busy || !allowed()) return false;
    panel.hidden = true;
    gallery.replaceChildren();
    dirty = false;
  };
  return panel;
}
