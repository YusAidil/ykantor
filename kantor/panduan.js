// Alur MP4 memakai layanan unggah, transkripsi, tema, paket dan render yang sama.
export function makeGuide({ api, open, refresh }) {
  const titles = ["Video", "Naskah", "Tema", "Paket AI", "Hasil AI"];
  function element(parent, tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  function section() {
    const p = element(document.body, "section", "", "studio-v2 guide");
    p.hidden = true;
    return p;
  }
  const create = section(),
    projects = section();
  let name = "",
    step = 0,
    resume = null,
    mode = "kode",
    timer,
    epoch = 0,
    busy = false,
    dirty = false;
  const body = element(create, "div", "", "guide-body"),
    notice = element(create, "p");
  notice.setAttribute("role", "status");
  const rows = element(projects, "div", "", "guide-body"),
    error = element(projects, "p");
  error.setAttribute("role", "status");
  const post = (path, data = {}) =>
    api(path, { method: "POST", body: JSON.stringify(data) });
  const service = () => "/api/v2/edit/" + name + "/";
  function message(text, bad = false) {
    notice.textContent = text;
    notice.dataset.error = String(bad);
  }
  function button(parent, label, fn, primary = false) {
    const b = element(parent, "button", label, primary ? "guide-main" : "");
    b.type = "button";
    if(primary)b.dataset.ykPrimary="";
    b.onclick = async () => {
      if (busy) return;
      busy = true;
      const panel = b.closest(".guide");
      panel.inert = true;
      try {
        await fn();
      } catch (e) {
        if (panel === projects) error.textContent = e.message;
        else message(e.message, true);
      } finally {
        panel.inert = false;
        busy = false;
      }
    };
    return b;
  }
  function jump(key) {
    busy = false;
    open(key);
  }
  function reset() {
    clearTimeout(timer);
    epoch++;
    body.replaceChildren();
    message("");
  }
  function later(fn) {
    const current = epoch;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (epoch === current && !busy)
        fn().catch((e) => message(e.message, true));
      else if (epoch === current) later(fn);
    }, 1000);
  }
  function select(n) {
    name = n;
    window.proyekStudio = "edit/" + n;
    window.ykantorRememberProject?.("video",n,step,`edit:${n}`);
  }
  function filePicker(accept, label) {
    const box = element(body, "label", label, "guide-file"),
      input = element(box, "input");
    input.type = "file";
    input.accept = accept;
    const display = element(box, "span", "Pilih berkas");
    input.addEventListener("change", () => {
      display.textContent = input.files[0]?.name || "Pilih berkas";
    });
    return input;
  }
  function next(text = "Lanjut", index = step + 1) {
    return button(body, text, () => show(index), true);
  }
  function note(text) {
    return element(body, "p", text);
  }
  function heading() {
    const top = element(body, "div", "", "guide-row");
    element(top, "small", "Langkah " + (step + 1) + " dari " + titles.length);
    if (step > 0) element(top, "strong", name);
    const track = element(body, "div", "", "guide-track");
    titles.forEach((title, i) => {
      const mark = element(track, "span");
      mark.title = title;
      mark.className = i <= step ? "done" : "";
    });
    element(body, "h3", titles[step]);
  }
  async function show(i) {
    if (dirty && !confirm("Buang perubahan teks yang belum disimpan?")) return;
    dirty = false;
    reset();
    step = i;
    if(name)window.ykantorRememberProject?.("video",name,i,mode+":"+name);
    heading();
    const current = epoch;
    create.closest("dialog")?.scrollTo(0, 0);
    if (i > 0)
      button(body, i === 1 ? "‹ Proyek Saya" : "‹ " + titles[i - 1], () =>
        i === 1 ? jump("proyek") : show(i - 1),
      ).className = "guide-back";
    if (i === 0) {
      note(
        "Pilih video MP4 dari perangkat ini. Video disimpan di laptop Anda.",
      );
      const file = filePicker(".mp4,video/mp4", "Video MP4 · maksimal 2 GB");
      const title = element(element(body, "label", "Nama proyek"), "input");
      title.placeholder = "Contoh: Liburan keluarga";
      title.maxLength = 40;
      file.onchange = () => {
        if (!title.value)
          title.value =
            file.files[0]?.name.replace(/\.mp4$/i, "").slice(0, 40) || "";
      };
      button(
        body,
        "Simpan video dan lanjut",
        async () => {
          const f = file.files[0];
          if (!f) throw Error("Pilih video MP4 terlebih dahulu.");
          if (!/\.mp4$/i.test(f.name) || f.size > 2 * 1024 ** 3)
            throw Error("Gunakan video MP4 hingga 2 GB.");
          const id = title.value
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[^a-z0-9]+/g, "-")
            .slice(0, 40)
            .replace(/^-|-$/g, "");
          if (!id) throw Error("Isi nama proyek dengan huruf atau angka.");
          if ((await api("/edits.json")).some((p) => p.nama === id))
            throw Error(
              "Nama ini sudah dipakai. Ganti nama atau buka Proyek Saya.",
            );
          message("Menyimpan video… Tunggu sampai selesai.");
          await api("/api/edit/" + id + "/video", { method: "PUT", body: f });
          select(id);
          mode = "kode";
          void refresh();
          await show(1);
        },
        true,
      );
      button(body, "Lanjutkan proyek lama", () => jump("proyek"));
      return;
    }
    if (i === 1) {
      const summary = note("Memeriksa suara video…"),
        progress = element(body, "progress");
      progress.max = 100;
      const transcript = element(body, "div", "", "guide-text");
      const start = button(
        body,
        "Buat transkrip otomatis",
        async () => {
          await post(service() + "generate", { bahasa: "id", model: "tiny" });
          await read();
        },
        true,
      );
      const cancel = button(body, "Batalkan proses", async () => {
        await post(service() + "batal");
        await read();
      });
      let source;
      const edit = button(body, "Periksa atau tulis sendiri", async () => {
        const saved = source?.segmen || [];
        let segments = saved;
        if (!saved.length) {
          const item = (await api("/edits.json")).find((x) => x.nama === name);
          if (epoch !== current) return;
          segments = [
            {
              mulai: 0,
              selesai: item.info.durasiDtk,
              teks: "",
              perkiraan: true,
            },
          ];
        }
        edit.hidden = go.hidden = start.hidden = transcript.hidden = true;
        summary.textContent = saved.length
          ? "Perbaiki teks yang kurang tepat. Waktu setiap bagian tetap tersimpan."
          : "Tulis naskah video. Untuk mengatur waktu per bagian, gunakan Sunting transkrip di Pengaturan Lanjutan.";
        const fields = element(body, "div", "", "guide-text");
        const inputs = segments.map((s) => {
          const field = element(
            element(
              fields,
              "label",
              saved.length
                ? Math.floor(s.mulai / 60) +
                    ":" +
                    String(Math.floor(s.mulai % 60)).padStart(2, "0")
                : "Naskah",
            ),
            "textarea",
          );
          field.value = s.teks;
          field.rows = 3;
          field.maxLength = 8000;
          field.oninput = () => {
            dirty = true;
          };
          return field;
        });
        button(
          body,
          "Simpan teks dan lanjut",
          async () => {
            const segmen = segments.map((s, i) => {
              const teks = inputs[i].value.trim();
              if (!teks)
                throw Error("Isi setiap bagian teks sebelum menyimpan.");
              return teks === s.teks ? s : { ...s, teks, kata: undefined };
            });
            const latest = await api(service() + "transkrip");
            if (JSON.stringify(latest.transkrip) !== JSON.stringify(source))
              throw Error("Teks berubah di tempat lain. Buka kembali proyek.");
            await api(service() + "transkrip", {
              method: "PUT",
              body: JSON.stringify({ ...source, segmen }),
            });
            dirty = false;
            await show(2);
          },
          true,
        );
        button(body, "Batal", () => show(1));
      });
      const go = next("Pilih tema");
      start.hidden = cancel.hidden = go.hidden = progress.hidden = true;
      async function read() {
        const r = await api(service() + "transkrip");
        if (epoch !== current) return;
        source = r.transkrip;
        const running = ["jalan", "membatalkan"].includes(r.job.status);
        const text = r.transkrip?.segmen?.map((x) => x.teks).join(" ") || "";
        transcript.textContent = text;
        transcript.hidden = !text;
        progress.hidden = !running;
        progress.value = r.job.persen || 0;
        cancel.hidden = !running;
        cancel.disabled = r.job.status === "membatalkan";
        start.hidden = running || !!text || !r.adaAudio;
        edit.hidden = go.hidden = running;
        summary.textContent = running
          ? r.job.pesan || "Mengubah suara menjadi teks…"
          : text
            ? "Transkrip tersimpan. Periksa nama dan kata yang kurang tepat."
            : r.adaAudio
              ? "Ubah ucapan bahasa Indonesia menjadi teks secara otomatis di laptop ini."
              : "Video ini tidak memiliki suara. Anda bisa menulis sendiri atau langsung memilih tema.";
        go.textContent =
          text || !r.adaAudio ? "Lanjut pilih tema" : "Lewati transkrip";
        if (r.job.status === "gagal") message(r.job.pesan, true);
        if (running) later(read);
      }
      await read();
      return;
    }
    if (i === 2) {
      const data = await api("/api/v22/list/" + name);
      if (epoch !== current) return;
      note(
        data.current
          ? "Tema aktif · " + data.current.nama
          : "Pilih tampilan untuk video Anda. Tema akan disertakan dalam paket AI.",
      );
      const list = element(body, "div", "", "guide-themes");
      const themes = data.themes.filter((t) => !t.arsip);
      for (const t of themes) {
        const card = element(list, "article");
        const cover = t.dokumen?.find((d) =>
            /^preview\/.+\.(png|jpe?g)$/i.test(d.lokasi),
          ),
          asset = t.aset.find((a) => a.tipe === "gambar");
        if (cover || asset) {
          const img = element(card, "img");
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          img.src = cover
            ? "/api/v22/thumbnail/" + cover.hash
            : "/api/v22/media/" + asset.hash;
        }
        element(card, "strong", t.nama);
        element(card, "small", t.deskripsi || "Koleksi aset");
        const same =
          data.current?.id === t.id && data.current.versi === t.versi;
        button(
          card,
          same ? "Lanjut dengan tema ini" : "Pilih tema ini",
          async () => {
            if (!same) {
              if (
                data.current &&
                !confirm(
                  "Ganti tema proyek " +
                    name +
                    " dengan " +
                    t.nama +
                    "? Versi lama tetap tersimpan.",
                )
              )
                return;
              await post("/api/v22/apply/" + name, {
                id: t.id,
                versi: t.versi,
                revision: data.versions.at(-1)?.id,
              });
            }
            await show(3);
          },
          true,
        );
      }
      if (!data.themes.some((t) => t.id === "studio-default"))
        button(
          body,
          "Tambahkan contoh Studio Default",
          async () => {
            const demo = await post("/api/v22/demo");
            await post("/api/v22/import", { token: demo.token });
            await show(2);
          },
          !themes.length,
        );
      button(
        body,
        data.current ? "Lanjut dengan tema aktif" : "Lanjut tanpa tema",
        () => show(3),
      );
      return;
    }
    if (i === 3) {
      const packageInfo = await api("/api/v22/list/" + name);
      if (epoch !== current) return;
      const activeTheme = packageInfo.current && packageInfo.themes.find((item) =>
        item.id === packageInfo.current.id && item.versi === packageInfo.current.versi);
      const docs = activeTheme?.dokumen || [];
      const skill = activeTheme?.skill?.terdeteksi ?? docs.some((item) => /(^|\/)SKILL\.md$/i.test(item.lokasi));
      const hasRules = activeTheme?.skill?.aturan ?? docs.some((item) => /(^|\/)(aturan|rules|references?)\//i.test(item.lokasi));
      const hasTemplate = activeTheme?.skill?.template ?? docs.some((item) => /(^|\/)(template|templates)\//i.test(item.lokasi) || /(^|\/)EditSaya\.tsx$/i.test(item.lokasi));
      note("Skill aktif: " + (skill ? activeTheme.nama : "tidak ada") +
        " · kelengkapan: " + (skill && hasRules && hasTemplate ? "lengkap" : skill ? "sebagian" : "tidak tersedia"));
      if (activeTheme && !skill) note("Tema ini belum memiliki SKILL.md yang tersimpan. Impor ulang ZIP skill asli dari menu Tema agar keahliannya masuk ke Paket AI.");
      note("Paket selalu menyertakan dokumen skill, aturan, contoh, template, metadata, dan instruksi untuk AI. Hanya media biner opsional yang dikeluarkan dari paket ringan.");

      const choices = element(body, "fieldset");
      element(choices, "legend", "Isi paket");
      const lightLabel = element(choices, "label", "Paket ringan · tanpa video/audio biner opsional", "v2-check");
      const light = element(lightLabel, "input");
      light.type = "radio";
      light.name = "paket-ai-mode";
      light.value = "light";
      light.checked = true;
      const fullLabel = element(choices, "label", "Paket lengkap · sertakan video, audio, dan aset media", "v2-check");
      const full = element(fullLabel, "input");
      full.type = "radio";
      full.name = "paket-ai-mode";
      full.value = "full";
      const requestLabel = element(body, "label", "Permintaan editing khusus (opsional)");
      const request = element(requestLabel, "textarea");
      request.rows = 3;
      request.maxLength = 12000;
      request.placeholder = "Contoh: buka dengan hook cepat, gunakan subtitle besar, dan pertahankan jeda di bagian akhir.";

      button(body, "Salin Perintah untuk AI", async () => {
        const include = full.checked;
        const { prompt: command } = await post(service() + "prompt", {
          full: include, video: include, audio: include, aset: include, request: request.value,
        });
        try {
          await navigator.clipboard.writeText(command);
          message("Perintah AI disalin. Tempel bersama ZIP yang sesuai dengan pilihan paket.");
        } catch {
          const copy = element(body, "textarea");
          copy.value = command;
          copy.select();
          if (document.execCommand("copy")) { copy.remove(); message("Perintah AI disalin."); }
          else message("Salin teks perintah yang tampil, lalu tempel bersama ZIP.", true);
        }
      });
      button(
        body,
        "Download Paket AI",
        async () => {
          const include = full.checked;
          const r = await post(service() + "paket", {
            full: include,
            video: include,
            audio: include,
            aset: include,
            request: request.value,
          });
          const link = document.createElement("a");
          link.href = r.url;
          link.download = "";
          link.click();
          message("Paket AI siap diunduh. Periksa 00-BACA-SAYA-DULU.md dan kirim ZIP beserta perintah yang disalin.");
        },
        true,
      );
      next("Saya sudah punya EditSaya.tsx");
      return;
    }
    note("Pilih berkas EditSaya.tsx dari AI. Gunakan hanya berkas yang Anda percaya karena isinya akan dijalankan di laptop.");
    const input = filePicker(".tsx", "Hasil edit dari AI");
      button(
        body,
        "Simpan dan lihat hasil",
        async () => {
          const f = input.files[0];
          if (!f || !/^EditSaya\.tsx$/i.test(f.name))
            throw Error("Pilih berkas bernama EditSaya.tsx.");
          const old = (await api("/edits.json")).find((p) => p.nama === name);
          if (!old?.adaVideo)
            throw Error("Proyek tidak ditemukan. Buka Proyek Saya.");
          if (
            old.adaKode &&
            !confirm(
              "Ganti hasil edit sebelumnya beserta berkas pendukungnya? Versi lama tetap ada di riwayat.",
            )
          )
            return;
          await api("/api/edit/" + name + "/kode?nama=EditSaya.tsx", {
            method: "PUT",
            body: f,
          });
          mode = "kode";
          void refresh();
          await show(4);
        },
        true,
      );
    note(
      "Jika AI memberi beberapa berkas, gunakan Pengaturan → Edit MP4 lanjutan.",
    );
    const endpoint = "/api/edit/" + name + "/",
      suffix = mode === "kode" ? "?mode=kode" : "";
    const selected = (await api("/edits.json")).find((p) => p.nama === name);
    if (epoch !== current) return;
    if (!(mode === "kode" ? selected?.siapKode : selected?.siap)) {
      note("Simpan EditSaya.tsx di atas untuk membuka preview dan render.");
      return;
    }
    note(
      "Periksa video terlebih dahulu. Jika sudah sesuai, buat video MP4 untuk disimpan.",
    );
    let requested = false;
    const prepare = button(body, "Lihat pratinjau", async () => {
      message("Menyiapkan pratinjau…");
      await post(endpoint + "preview" + suffix);
      requested = true;
      await check();
    });
    const link = element(body, "a", "Buka pratinjau ↗");
    link.target = "ykantor-preview";
    link.addEventListener("click", (event) => {
      const tab = window.open(link.href, "ykantor-preview");
      if (tab) {
        event.preventDefault();
        window.ykantorPreviewTab = tab;
      }
    });
    const closePreview = button(body, "Tutup preview", async () => {
      await post("/api/preview-mati");
      const tab = window.ykantorPreviewTab;
      if (tab && !tab.closed) tab.close();
      window.ykantorPreviewTab = null;
      requested = false;
      await check();
    });
    const finish = button(
      body,
      "Buat video MP4",
      async () => {
        await post(endpoint + "render" + suffix);
        message("Sedang membuat video…");
        await check();
      },
      true,
    );
    const bar = element(body, "progress");
    bar.max = 100;
    const cancel = button(body, "Batalkan pembuatan video", async () => {
      const j = await api("/api/job");
      if (j.episode === name && j.jenis === mode && j.status === "jalan")
        await post("/api/batal");
      await check();
    });
    link.hidden = bar.hidden = cancel.hidden = closePreview.hidden = true;
    button(body, "Buka Hasil Render", () => jump("hasil"));
    async function check() {
      const [p, j] = await Promise.all([api("/api/preview"), api("/api/job")]);
      if (epoch !== current) return;
      const same = p.episode === name && p.jenis === mode,
        rendering = j.status === "jalan",
        own = j.episode === name && j.jenis === mode;
      const waiting = ["menyalakan", "mematikan"].includes(p.status);
      link.hidden = !(requested && same && p.status === "siap" && p.url);
      closePreview.hidden = !(requested && same && (p.status === "siap" || waiting));
      if (!link.hidden)
        link.href = p.url + "/" + (mode === "kode" ? "EditKode" : "EditVideo");
      prepare.disabled = finish.disabled = rendering || waiting;
      bar.hidden = cancel.hidden = !rendering || !own;
      bar.value = j.persen || 0;
      if (rendering)
        message(
          own
            ? "Membuat video · " + (j.persen || 0) + "%"
            : "Tunggu video lain selesai.",
        );
      else if (waiting) message("Menyiapkan pratinjau…");
      else if (same && p.status === "gagal") message(p.pesan, true);
      else if (own && j.status === "gagal") message(j.pesan, true);
      else if (own && j.status === "selesai" && j.revisi === selected.revisi)
        message("Video sudah siap di Hasil Render.");
      else if (!link.hidden)
        message("Klik Buka pratinjau, lalu tekan tombol putar.");
      else message("");
      if (waiting || rendering) later(check);
    }
    await check();
  }
  create.open = async () => {
    create.hidden = false;
    if(resume===null){
      const recent=window.ykantorLastProject?.();
      if(recent?.kind==="video"){
        const project=(await api("/edits.json")).find(item=>item.nama===recent.id&&item.adaVideo);
        if(project){name=project.nama;mode=project.siapKode?"kode":"edit";const requested=Number(recent.step);resume=Number.isInteger(requested)&&requested>=0&&requested<titles.length?requested:1;}
      }
    }
    const index = resume ?? 0;
    resume = null;
    await show(index);
  };
  create.close = () => {
    if (
      busy ||
      (dirty && !confirm("Buang perubahan teks yang belum disimpan?"))
    )
      return false;
    dirty = false;
    reset();
    create.hidden = true;
    return true;
  };
  projects.open = async () => {
    projects.hidden = false;
    rows.replaceChildren();
    error.textContent = "";
    const id = ++epoch;
    const items = (await api("/edits.json")).filter((x) => x.adaVideo);
    if (epoch !== id) return;
    element(
      rows,
      "p",
      items.length
        ? "Pilih video untuk melanjutkan."
        : "Belum ada proyek video.",
    );
    button(rows, "Buat video baru", () => jump("buat"), true);
    for (const item of items) {
      const card = element(rows, "article");
      element(card, "strong", item.nama);
      element(
        card,
        "p",
        Math.ceil(item.info.durasiDtk) +
          " detik · " +
          (item.siapKode || item.siap ? "Siap ditinjau" : "Video tersimpan"),
      );
      const actions = element(card, "div", "", "v2-actions");
      const launch = (index) => {
        select(item.nama);
        mode = item.siapKode ? "kode" : "edit";
        resume = index;
        jump("buat");
      };
      button(actions, "Lanjut edit", () => launch(1));
      button(actions, "Unggah hasil AI", () => launch(4));
      if (item.siapKode || item.siap)
        button(actions, "Lihat hasil edit", () => launch(4), true);
      button(actions, "Riwayat", () => {
        select(item.nama);
        jump("versi");
      });
    }
  };
  projects.close = () => {
    epoch++;
    projects.hidden = true;
  };
  return { create, projects };
}
