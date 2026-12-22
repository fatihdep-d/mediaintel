function createDesk({
  $,
  esc,
  map,
  icon,
  sheet,
  ask,
  toast,
  own,
  reports,
  user,
  admin,
  db,
  seed,
  q,
  date,
  now,
  badgeState,
  reader,
}) {
  const theme = `<button type="button" class="square switchMode" data-theme aria-label="Ganti tema">${icon("moon")}</button>`;
  function notifications() {
    const links = [];
    const unread = (db.alerts || []).filter((a) => !a.read);
    if (unread.length)
      links.push(
        '<a href="/ruang/notifikasi">' +
          icon("bell") +
          unread.length +
          " pembaruan baru · Buka notifikasi</a>",
      );
    for (const s of own) {
      if (s.status !== (admin ? "Tinjauan" : "Revisi")) continue;
      links.push(
        `<a href="/ruang/tulis/?id=${s.id}">${icon("file-text")}<span>${admin ? "Tinjau" : "Revisi"} · ${esc(s.title)}${s.note ? `<small>${esc(s.note)}</small>` : ""}</span></a>`,
      );
    }
    for (const r of reports.filter(
      (r) => r.status === (admin ? "Baru" : "Ditugaskan"),
    ))
      links.push(
        `<a href="/ruang/laporan">${icon("megaphone")}${admin ? "Laporan baru" : "Penugasan"} · ${esc(r.title)}</a>`,
      );
    const total = db.comments.filter((c) => !c.approved).length;
    if (admin && total)
      links.push(
        `<a href="/ruang/komentar">${icon("message-square")}${total} komentar menunggu</a>`,
      );
    return (
      `<button class="square alerts" data-panel="alerts" aria-label="Notifikasi, ${links.length} pekerjaan" aria-haspopup="dialog">${icon("bell")}${links.length ? `<span>${links.length}</span>` : ""}</button>` +
      sheet(
        "alerts",
        "Notifikasi",
        `<div class="demoLinks">${links.join("") || "<p>Semua pekerjaan sudah ditangani.</p>"}</div>`,
      )
    );
  }
  function calendar() {
    const day = 86400000,
      wita = (stamp) =>
        new Date(stamp + 8 * 3600000).toISOString().slice(0, 10);
    const today = wita(now),
      raw = q.get("bulan");
    const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(raw)
      ? raw
      : today.slice(0, 7);
    const first = Date.parse(month + "-01T00:00:00Z"),
      d = new Date(first);
    const near = (n) =>
      new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1))
        .toISOString()
        .slice(0, 7);
    const label = d.toLocaleString("id-ID", {
      timeZone: "UTC",
      month: "long",
      year: "numeric",
    });
    const offset = (d.getUTCDay() + 6) % 7,
      days = new Date(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
      ).getUTCDate();
    const items = own
      .flatMap((s) => [
        ...(s.live ? [s.live] : []),
        ...(s.status === "Terjadwal" ? [s] : []),
      ])
      .filter(
        (s) =>
          s.time &&
          ["Terjadwal", "Terbit"].includes(s.status) &&
          wita(s.time).startsWith(month),
      )
      .sort((a, b) => a.time - b.time);
    const cells = Array.from({ length: days }, (_, i) => {
      const iso = wita(first + day * i),
        entries = items.filter((s) => wita(s.time) === iso),
        planned = entries.some((s) => s.status === "Terjadwal");
      const attrs = `aria-label="${i + 1} ${label}, ${entries.length} berita" ${iso === today ? 'aria-current="date"' : ""}`;
      return entries.length
        ? `<button data-day="${iso}" ${attrs} class="${planned ? "planned" : ""}">${i + 1}<small>${entries.length}</small></button>`
        : `<span ${iso === today ? 'aria-current="date"' : ""}>${i + 1}</span>`;
    });
    return `<section class="panel calendar"><div class="flex"><a aria-label="Bulan sebelumnya" href="?bulan=${near(-1)}">${icon("arrow-left")}</a><h3>${label}</h3><a aria-label="Bulan berikutnya" href="?bulan=${near(1)}">${icon("arrow-right")}</a></div>
      <div class="monthGrid">${map(["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"], (v) => "<b>" + v + "</b>")}${"<i></i>".repeat(offset)}${cells.join("")}</div>
      <div class="calendarKey">${badgeState("Terbit")} ${badgeState("Terjadwal")} <small>WITA</small><a href="/ruang/kalender">Bulan ini</a></div>
      <div class="agenda"><button type="button" id="wholeMonth" hidden>Semua tanggal</button>
      ${map(items, (s) => `<a data-date="${wita(s.time)}" href="/ruang/tulis/?id=${s.id}"><small>${date(s.time)}</small> ${badgeState(s.status)}<h3>${esc(s.title)}</h3></a>`) || "<p>Belum ada berita untuk bulan ini.</p>"}</div></section>`;
  }
  const covers = [
    "city",
    "rice",
    "money",
    "law",
    "island",
    "field",
    "library",
    "team",
    "record",
  ];
  const fallback = (id) => covers[id - 1] || "city";
  const fields = [
    "seo",
    "source",
    "slug",
    "title",
    "headline",
    "body",
    "summary",
    "channel",
    "caption",
    "credit",
    "cover",
    "x",
    "y",
    "when",
  ];
  const art = (key) => "/assets/" + key + ".jpg";
  function media(s, r) {
    const selected = s?.image;
    const choices = map(
      Object.keys(seed.photos),
      (key) => `<option value="${key}">${esc(seed.photos[key])}</option>`,
    );
    return `<section class="mediaTools"><h3>Visual berita</h3><label>Foto utama<select name="cover">${selected ? '<option value="current">Gunakan foto saat ini</option>' : ""}<option value="auto">Otomatis sesuai kanal</option>${choices}${map(db.library, (m) => `<option value="${esc(m.image)}">${esc(m.title || "Pustaka media")}</option>`)}</select></label>
    <div class="focusTool"><img id="crop" alt="Contoh potongan foto"><div><strong>Titik fokus</strong>
    <label>Horizontal<input type="range" min="0" max="100" value="${s?.x ?? 50}" name="x"></label>
    <label>Vertikal<input type="range" min="0" max="100" value="${s?.y ?? 50}" name="y"></label></div></div>
    <details><summary>Galeri ilustrasi · hingga 4 foto tambahan</summary><div class="imageGrid">${map(Object.entries(seed.photos), ([key, label]) => `<label><input type="checkbox" name="gallery" value="${key}" ${s?.gallery?.includes(key) ? "checked" : ""}><img loading="lazy" src="${art(key)}" alt="">${esc(label)}</label>`)}</div></details></section>`;
  }
  function snapshot(s) {
    const version = {
      time: s.updated,
      status: s.status,
      by: s.editor || s.author,
      note: s.note,
      values: {},
    };
    for (const field of fields)
      if (field !== "when")
        version.values[field] =
          s[field] ?? (field === "x" || field === "y" ? 50 : "");
    version.values.gallery = s.gallery || [];
    version.values.cover =
      Object.keys(seed.photos).find((k) => art(k) === s.image) || "current";
    s.versions = [version, ...(s.versions || [])].slice(0, 8);
  }
  function versions(s, editable) {
    if (!s?.versions?.length) return "";
    return `<details class="versions"><summary>Riwayat revisi (${s.versions.length})</summary>${map(s.versions, (v, i) => `<section><small>${date(v.time)} · ${esc(db.users.find((u) => u.id === v.by)?.name)} · ${esc(v.status)}</small><h3>${esc(v.values.title)}</h3>${v.note ? "<p>" + esc(v.note) + "</p>" : ""}<button type="button" class="light" data-diff="${i}">Bandingkan dengan editor</button><div class="textDiff" hidden></div><details><summary>Lihat naskah</summary><p>${esc(v.values.body)}</p></details>${editable ? `<button type="button" class="light" data-restore="${i}">Pulihkan teks</button>` : ""}</section>`)}</details>`;
  }
  let upload = "",
    committed = false,
    dirty = false,
    timer,
    backupKey,
    update = () => {};
  function cover(form) {
    const s = own.find((s) => s.id === +form.dataset.id),
      r = reports.find((r) => r.id === +q.get("laporan")),
      choice = form.elements.cover?.value || "current";
    return (
      upload ||
      db.library.find((m) => m.image === choice)?.image ||
      (choice === "current" ? s?.image : null) ||
      art(
        Object.hasOwn(seed.photos, choice)
          ? choice
          : fallback(+form.elements.channel.value),
      )
    );
  }
  function setImage(src) {
    upload = src;
    update();
  }
  function finish(clear = true) {
    committed = true;
    clearTimeout(timer);
    try {
      if (clear && backupKey) localStorage.removeItem(backupKey);
    } catch {}
  }
  function setup() {
    const prefix = user && "mi.live.draft." + user.id + ".";
    const snapshots = () => {
      try {
        return Object.keys(localStorage)
          .filter((k) => k.startsWith(prefix))
          .flatMap((key) => {
            try {
              const entry = JSON.parse(localStorage.getItem(key));
              if (!entry?.values || !entry.time) return [];
              const scope = key.slice(prefix.length).split(".")[0];
              const story = Number(scope) || 0;
              if (story && !own.some((s) => s.id === story)) return [];
              return [{ key, scope, story, ...entry }];
            } catch {
              return [];
            }
          })
          .sort((a, b) => b.time - a.time);
      } catch {
        return [];
      }
    };
    const directory = $("#backups");
    if (directory && prefix) {
      const render = () => {
        const entries = snapshots();
        directory.hidden = !entries.length;
        directory.innerHTML =
          "<summary>Cadangan di perangkat ini (" +
          entries.length +
          ")</summary>" +
          map(entries, (entry, i) => {
            const params = new URLSearchParams({
              pulihkan: entry.key.slice(prefix.length),
            });
            if (entry.story) params.set("id", entry.story);
            const report = entry.report || Number(entry.scope.split("-")[1]);
            if (report) params.set("laporan", report);
            return `<div class="deviceLine"><div><strong>${esc(entry.values.title || "Tanpa judul")}</strong><br><small>${date(entry.time)} · ${esc(entry.key.slice(-8))}</small></div>
              <a class="btn light" href="/ruang/tulis/?${esc(params)}">Pulihkan</a>
              <button type="button" data-remove="${i}">Hapus</button></div>`;
          });
        directory.querySelectorAll("[data-remove]").forEach(
          (btn) =>
            (btn.onclick = () =>
              ask("Hapus cadangan ini dari perangkat?", () => {
                localStorage.removeItem(entries[+btn.dataset.remove].key);
                render();
              })),
        );
      };
      render();
      window.addEventListener("storage", render);
    }
    const month = $(".calendar");
    if (month) {
      const select = (iso) => {
        $("#wholeMonth").hidden = !iso;
        month
          .querySelectorAll("[data-date]")
          .forEach((a) => (a.hidden = !!iso && a.dataset.date !== iso));
        month
          .querySelectorAll("[data-day]")
          .forEach((b) =>
            b.setAttribute("aria-pressed", String(b.dataset.day === iso)),
          );
      };
      month
        .querySelectorAll("[data-day]")
        .forEach((b) => (b.onclick = () => select(b.dataset.day)));
      $("#wholeMonth").onclick = () => select(null);
    }
    const form = $("form[data-op=save]");
    if (!form || !form.elements.cover) return;
    const s = own.find((s) => s.id === +form.dataset.id);
    const e = form.elements,
      status = $("#draftStatus");
    const gallery = [...form.querySelectorAll("[name=gallery]")];
    // Each document writes to a separate slot, even if its URL was duplicated.
    const report = Number(q.get("laporan")) || 0;
    const scope = String(s?.id || "new-" + report);
    const selected = q.get("pulihkan") || q.get("draf");
    const prior =
      selected &&
      snapshots().find((b) => b.scope === scope && b.key === prefix + selected);
    // A normal reload retains its key. Duplicated tabs get independent slots.
    const reload =
      performance.getEntriesByType("navigation")[0]?.type === "reload";
    const slot =
      reload &&
      prior &&
      !q.has("pulihkan") &&
      (!s || s.updated === prior.updated)
        ? selected
        : scope + "." + crypto.randomUUID();
    backupKey = prefix + slot;
    const url = new URL(location.href);
    url.searchParams.delete("pulihkan");
    // Do not lose the recovery link if the page closes before the first write.
    if (!prior) {
      url.searchParams.set("draf", slot);
      history.replaceState(null, "", url);
    }
    const refresh = () => {
      const image = cover(form);
      if ($("#crop").getAttribute("src") !== image) $("#crop").src = image;
      $("#crop").style.objectPosition = e.x.value + "% " + e.y.value + "%";
      $("#crop").classList.toggle(
        "vertical",
        Math.abs(e.x.value - 50) > Math.abs(e.y.value - 50),
      );
      for (const input of gallery) {
        input.disabled = art(input.value) === image;
        if (input.disabled) input.checked = false;
      }
      const title = e.headline.value.trim() || e.title.value.trim();
      $("#shortInfo").textContent =
        title.length > 76
          ? "Judul panjang. Isi judul singkat agar mudah dibaca di ponsel."
          : title.length + " karakter di beranda";
    };
    const backup = () => {
      if (committed || !dirty) return;
      clearTimeout(timer);
      const values = {
        gallery: gallery.filter((g) => g.checked).map((g) => g.value),
      };
      for (const name of fields) if (e[name]) values[name] = e[name].value;
      try {
        const snapshot = {
          values,
          report,
          version: s?.version,
          upload,
          time: Date.now(),
          updated: s?.updated,
        };
        let textOnly = false;
        try {
          localStorage.setItem(backupKey, JSON.stringify(snapshot));
        } catch (error) {
          if (!upload) throw error;
          textOnly = true;
          localStorage.setItem(
            backupKey,
            JSON.stringify({ ...snapshot, upload: "", textOnly }),
          );
        }
        dirty = false;
        if (url.searchParams.get("draf") !== slot) {
          url.searchParams.set("draf", slot);
          history.replaceState(null, "", url);
        }
        $("#discardBackup").hidden = false;
        delete status.dataset.error;
        status.textContent =
          "Cadangan otomatis · " +
          new Date().toLocaleTimeString("id-ID", {
            timeZone: "Asia/Makassar",
          }) +
          " WITA";
        if (textOnly)
          status.textContent +=
            " · Foto tidak muat, pilih ulang saat memulihkan.";
      } catch {
        status.dataset.error = "true";
        status.textContent = "Penyimpanan penuh. Simpan draf sebelum keluar.";
      }
    };
    update = () => {
      refresh();
      dirty = true;
      status.textContent = "Menyimpan cadangan…";
      clearTimeout(timer);
      timer = setTimeout(backup, 2000);
    };
    const restore = (values, onlyText = false) => {
      for (const name of onlyText
        ? [
            "title",
            "headline",
            "body",
            "summary",
            "channel",
            "seo",
            "source",
            "slug",
          ]
        : fields)
        if (e[name] && values[name] != null) e[name].value = values[name];
      if (!onlyText)
        gallery.forEach(
          (input) => (input.checked = values.gallery?.includes(input.value)),
        );
      e.body.dispatchEvent(new Event("draftrestored", { bubbles: true }));
      // Restoring a snapshot sets values directly, without the usual input events.
      form
        .querySelectorAll("select")
        .forEach((select) =>
          select.dispatchEvent(new Event("change", { bubbles: true })),
        );
      refresh();
    };
    const original = Object.fromEntries(new FormData(form));
    original.gallery = gallery.filter((g) => g.checked).map((g) => g.value);
    const discard = $("#discardBackup");
    function reset() {
      clearTimeout(timer);
      dirty = false;
      localStorage.removeItem(backupKey);
      upload = "";
      form.reset();
      restore(original);
      if ($("#preview")) $("#preview").hidden = true;
      if ($("#fileName")) $("#fileName").textContent = "Belum ada foto";
      discard.hidden = true;
      status.textContent = "Cadangan tab ini dibuang";
    }
    function restoreBackup(entry) {
      upload = e.foto ? entry.upload || "" : "";
      if (e.foto) e.foto.value = "";
      if (upload) {
        if ($("#fileName")) $("#fileName").textContent = "Foto dipulihkan";
        $("#preview").src = upload;
        $("#preview").hidden = false;
      }
      restore(entry.values);
      update();
      backup();
      if (!dirty)
        status.textContent =
          "Cadangan dipulihkan · " +
          date(entry.time) +
          (entry.textOnly ? " · Pilih foto kembali." : "");
    }
    discard.onclick = () =>
      ask("Buang cadangan tab ini dan kembali ke naskah awal?", reset);
    if (prior) {
      if (s && s.updated !== prior.updated) {
        status.textContent =
          "Versi server telah berubah. Periksa teks sebelum menyimpan.";
        const restoreOld = document.createElement("button");
        restoreOld.type = "button";
        restoreOld.textContent = "Pulihkan cadangan lama";
        status.after(restoreOld);
        restoreOld.onclick = () =>
          ask("Ganti isi editor dengan salinan lama?", () => {
            restoreBackup(prior);
            restoreOld.remove();
          });
      } else restoreBackup(prior);
    } else if (selected)
      status.textContent = "Cadangan tidak ditemukan di perangkat ini.";
    refresh();
    document.querySelectorAll("[data-restore]").forEach(
      (btn) =>
        (btn.onclick = () =>
          ask(
            "Ganti teks di editor dengan revisi ini? Foto dan jadwal tetap sama.",
            () => {
              restore(s.versions[+btn.dataset.restore].values, true);
              update();
              backup();
              toast("Teks dipulihkan ke editor");
            },
          )),
    );
    form.addEventListener("input", (event) => {
      const input = event.target;
      if (input.name === "cover") {
        upload = "";
        if (e.foto) e.foto.value = "";
        if ($("#preview")) $("#preview").hidden = true;
        if ($("#fileName")) $("#fileName").textContent = "Belum ada foto";
      }
      if (
        input.name === "gallery" &&
        gallery.filter((g) => g.checked).length > 4
      ) {
        input.checked = false;
        toast("Pilih hingga empat foto tambahan.");
      }
      update();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) backup();
    });
    window.addEventListener("pagehide", backup);
    window.addEventListener("beforeunload", (event) => {
      if (committed || !dirty) return;
      backup();
      event.preventDefault();
      event.returnValue = true;
    });
    document.addEventListener("click", (event) => {
      const a = event.target.closest("a[href]");
      if (!a || !dirty || committed || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      ask(
        "Tinggalkan editor? Perubahan terakhir akan dicadangkan di browser ini.",
        () => {
          backup();
          if (!dirty) location.assign(a.href);
        },
      );
    });
  }
  return {
    theme,
    notifications,
    calendar,
    media,
    versions,
    snapshot,
    cover,
    setup,
    finish,
    setImage,
  };
}
