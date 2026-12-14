import { projects } from "./studio-v2.js";

export function makePanel(history) {
  const panel = document.createElement("section");
  panel.className = "studio-v2";
  panel.hidden = true;
  document.body.append(panel);
  panel.innerHTML =
    "<label>Proyek MP4<select data-project></select></label>" +
    (history
      ? ""
      : '<fieldset><legend>Impor ZIP tema atau beberapa media</legend><input type="file" multiple><button data-inspect>Periksa</button><button data-import hidden>Impor</button></fieldset>' +
        '<input type="search" placeholder="Cari nama atau tag"><div class="v2-grid"><select data-type aria-label="Jenis"><option value="">Semua jenis</option><option>gambar</option><option>audio</option><option>font</option></select><select data-theme aria-label="Tema"></select></div>') +
    '<p role="status"></p><div class="v22-list"></div>';
  const get = (s) => panel.querySelector(s);
  const project = get("[data-project]"),
    list = get(".v22-list"),
    status = get("[role=status]");
  let data,
    token,
    counter = 0;
  const request = async (action, body, global = false) => {
    const response = await fetch(
      "/api/v22/" +
        action +
        (global || !project.value ? "" : "/" + project.value.slice(5)),
      body === undefined
        ? { cache: "no-store" }
        : {
            method: "POST",
            headers: { "x-kantorin": "1" },
            body: body instanceof Blob ? body : JSON.stringify(body),
          },
    );
    const result = await response.json();
    if (!response.ok) throw Error(result.pesan);
    return result;
  };
  function bind(button, fn) {
    button.onclick = async () => {
      button.disabled = true;
      try {
        await fn();
      } catch (e) {
        status.textContent = e.message;
      } finally {
        button.disabled = false;
      }
    };
  }
  function draw() {
    list.replaceChildren();
    function card(title, details) {
      const el = document.createElement("article");
      const heading = document.createElement("strong"),
        info = document.createElement("p");
      heading.textContent = title;
      info.textContent = details;
      el.append(heading, info);
      list.append(el);
      function button(label, fn) {
        const b = document.createElement("button");
        b.textContent = label;
        bind(b, fn);
        el.append(b);
      }
      return { el, button };
    }
    if (history) {
      for (const rev of [...data.versions].reverse()) {
        const { button } = card(
          rev.label + " · " + rev.id.slice(0, 8),
          new Date(rev.waktu).toLocaleString("id-ID") +
            " · " +
            rev.changes.join(", "),
        );
        button("Label", async () => {
          const label = prompt("Nama versi", rev.label);
          if (label) {
            await request("label", { id: rev.id, label });
            await refresh();
          }
        });
        for (const mode of ["kode", "json"])
          if (rev[mode])
            button("Preview " + mode, async () => {
              await request("preview", { id: rev.id, mode });
              status.textContent = "Menyiapkan preview…";
              for (let i = 0; i < 90; i++) {
                const p = await (await fetch("/api/preview")).json();
                if (p.url) {
                  const link = document.createElement("a");
                  link.href = p.url;
                  link.target = "_blank";
                  link.textContent = "Buka preview " + rev.id.slice(0, 8);
                  status.replaceChildren(link);
                  return;
                }
                await new Promise((resolve) => setTimeout(resolve, 700));
              }
              throw Error("Preview belum siap. Periksa menu Render.");
            });
        button("Pulihkan", async () => {
          if (confirm("Pulihkan versi ini sebagai revisi baru?")) {
            await request("restore", { id: rev.id });
            await refresh();
          }
        });
      }
    } else {
      const search = get("[type=search]").value.toLowerCase();
      for (const t of data.themes) {
        const key = t.id + "@" + t.versi;
        if (get("[data-theme]").value && get("[data-theme]").value !== key)
          continue;
        const items = t.aset.filter(
          (a) =>
            (!get("[data-type]").value ||
              a.tipe === get("[data-type]").value) &&
            [a.id, a.nama, a.tag].join(" ").toLowerCase().includes(search),
        );
        if (!items.length) continue;
        const group = card(t.nama + " · " + key, t.arsip ? "Diarsipkan" : "");
        group.button(t.arsip ? "Aktifkan kembali" : "Arsipkan", async () => {
          await request(
            "archive",
            { id: t.id, versi: t.versi, arsip: !t.arsip },
            true,
          );
          await refresh();
        });
        if (t.arsip)
          group.button("Hapus permanen", async () => {
            if (
              confirm("Hapus tema " + t.nama + " dan media yang tidak dirujuk?")
            ) {
              await request("remove", { id: t.id, versi: t.versi }, true);
              await refresh();
            }
          });
        for (const a of items) {
          const selected = data.selected.some(
            (s) => s.id === a.id && s.tema === t.id && s.versi === t.versi,
          );
          if (t.arsip && !selected) continue;
          const { el, button } = card(
            a.nama + " · " + a.id,
            [
              a.tipe,
              a.ukuran + " B",
              a.kredit,
              a.lisensi,
              "Pemakai " + (data.users[a.hash] || []).join(", "),
            ]
              .filter(Boolean)
              .join(" · "),
          );
          const src = "/api/v22/media/" + a.hash;
          if (a.tipe === "font") {
            const font = new FontFace("f" + a.hash, "url(" + src + ")");
            font
              .load()
              .then(() => {
                document.fonts.add(font);
                el.querySelector("strong").style.fontFamily = font.family;
              })
              .catch(() => {});
          } else {
            const media = document.createElement(
              a.tipe === "audio" ? "audio" : "img",
            );
            media.src = src;
            media.controls = true;
            media.preload = "none";
            el.append(media);
            if (a.tipe === "audio")
              button("Stop", () => {
                media.pause();
                media.currentTime = 0;
              });
          }
          if (project.value)
            button(selected ? "Lepas" : "Pasang", async () => {
              await request("toggle", { tema: t.id, versi: t.versi, id: a.id });
              await refresh();
            });
        }
      }
    }
    if (!list.children.length)
      list.textContent = history
        ? "Belum ada versi MP4."
        : "Belum ada aset yang cocok.";
  }
  async function refresh() {
    const id = ++counter;
    const result = await request("list");
    if (id !== counter) return;
    if (project.value && result.versions.length)
      project.selectedOptions[0].textContent =
        project.value.slice(5) +
        " · MP4 · " +
        result.versions.at(-1).id.slice(0, 8);
    data = result;
    status.textContent = project.value
      ? "Versi aktif " + (data.versions.at(-1)?.id.slice(0, 8) || "awal")
      : "Pilih MP4 untuk mengelola proyek.";
    if (!history) {
      const themes = get("[data-theme]"),
        prior = themes.value;
      themes.replaceChildren(new Option("Semua tema", ""));
      for (const t of data.themes)
        themes.add(new Option(t.nama + " " + t.versi, t.id + "@" + t.versi));
      themes.value = prior;
    }
    draw();
  }
  project.onchange = () => {
    list.replaceChildren();
    window.proyekStudio = project.value;
    void refresh();
  };
  if (!history) {
    for (const selector of ["[type=search]", "[data-theme]", "[data-type]"])
      get(selector).oninput = draw;
    get("[type=file]").onchange = () => {
      get("[data-import]").hidden = true;
    };
    bind(get("[data-inspect]"), async () => {
      const files = [...get("[type=file]").files];
      if (!files.length) throw Error("Pilih ZIP atau media.");
      const { downloadZip } = await import("/zip-v22.js");
      const zip =
        files.length === 1 && /\.zip$/i.test(files[0].name)
          ? files[0]
          : await downloadZip(files).blob();
      const r = await request("inspect", zip, true);
      token = r.token;
      status.textContent = [
        r.baru + " baru",
        r.ulang + " dipakai ulang",
        Number(r.konflik) + " konflik",
        r.ukuran + " B",
        r.ditolak.length + " dilewati " + r.ditolak.join(", "),
      ].join(" · ");
      get("[data-import]").hidden = r.konflik || !(r.baru + r.ulang);
    });
    bind(get("[data-import]"), async () => {
      await request("import", { token }, true);
      get("[data-import]").hidden = true;
      await refresh();
    });
  }
  panel.open = async () => {
    list.replaceChildren();
    panel.hidden = false;
    await projects(project);
    if (project.value.startsWith("episode/")) project.value = "";
    for (const o of [...project.options])
      if (o.value.startsWith("episode/")) o.remove();
    await refresh();
  };
  panel.close = () => {
    panel.hidden = true;
    for (const audio of panel.querySelectorAll("audio")) audio.pause();
  };
  return panel;
}
