function createWorkspace({
  $,
  db,
  q,
  user,
  admin,
  esc,
  map,
  form,
  button,
  input,
  file,
  date,
  find,
  toast,
  ops,
}) {
  const cfg = db.config,
    allow = (key) => admin || user?.rights?.[key] !== false;
  const dt = (t) =>
    t ? new Date(t + 28800000).toISOString().slice(0, 16) : "";
  const opt = (v, t, selected) =>
    `<option value="${esc(v)}" ${String(v) === String(selected) ? "selected" : ""}>${esc(t)}</option>`;
  const check = (key, label, on) =>
    `<label class="optIn"><input name="${key}" type="checkbox" ${on ? "checked" : ""}>${label}</label>`;
  const confirm = (label, val, question) => button(label, val, "btn", question);
  const when = (name, label, t) =>
    `<label>${label} (WITA)<input type="datetime-local" name="${name}" value="${dt(t)}"></label>`;
  const rangeDate = (ts) => new Date(ts + 28800000).toISOString().slice(0, 10);
  const who = (id) => find(db.users, id)?.name || "Tim redaksi";
  const filter = (key, items, all) =>
    `<select name="${key}" aria-label="${all}">${opt("", all, "")}${map([...new Set(items)], (x) => opt(x, x, q.get(key)))}</select>`;
  const controls = (extra) =>
    `<form class="actions deskFilters"><input type="search" name="q" aria-label="Cari" placeholder="Cari…" value="${esc(q.get("q"))}">${extra}<label>Tanggal (WITA)<input type="date" name="tanggal" value="${esc(q.get("tanggal"))}"></label>${button("Terapkan")}<a href="${esc(location.pathname)}">Reset</a></form>`;
  const match = (text, time) =>
    (!q.get("tanggal") || q.get("tanggal") === rangeDate(time)) &&
    text.toLowerCase().includes((q.get("q") || "").trim().toLowerCase());
  const empty = `<div class="empty"><h3>Belum ada data</h3>${[...q.values()].some(Boolean) ? '<p>Coba periode atau kata kunci lain.</p><a class="btn light" href="' + esc(location.pathname) + '">Reset filter</a>' : "<p>Data akan tampil setelah ada aktivitas.</p>"}</div>`;
  function log() {
    const rows = db.log.filter(
      (l) =>
        match(l.event + " " + l.by + " #" + l.object, l.time) &&
        (!q.get("event") || l.event === q.get("event")) &&
        (!q.get("by") || l.by === q.get("by")),
    );
    return (
      controls(
        filter(
          "event",
          db.log.map((l) => l.event),
          "Semua aktivitas",
        ) +
          filter(
            "by",
            db.log.map((l) => l.by),
            "Semua anggota",
          ),
      ) +
      `<section class="panel"><h3>${rows.length} aktivitas</h3>${map(rows, (l) => `<div class="deviceLine"><div><strong>${esc(l.event)} ${l.object ? "#" + l.object : ""}</strong><br><small>${esc(l.by)}</small></div><small>${date(l.time)}</small></div>`) || empty}</section>`
    );
  }
  function media() {
    const rows = db.library.filter(
      (m) =>
        match([m.title, m.credit, who(m.owner)].join(" "), m.time) &&
        (!q.get("credit") || q.get("credit") === m.credit),
    );
    return (
      (allow("upload")
        ? `<details class="panel"><summary>Unggah foto baru</summary>${form("media", input("Nama foto", "title", 160) + '<label>Kredit foto<input name="credit" maxlength="90"></label>' + file.replace(" (opsional)", "") + button("Unggah foto"))}</details>`
        : "") +
      controls(
        filter(
          "credit",
          db.library.map((m) => m.credit).filter(Boolean),
          "Semua kredit",
        ),
      ) +
      `<div class="library">${map(rows, (m) => `<figure class="panel"><a href="${esc(m.image)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(m.image)}" alt="${esc(m.title)}"></a><figcaption><strong>${esc(m.title || "Foto tim")}</strong><br><small>${esc(m.credit || who(m.owner))} · ${date(m.time)}</small></figcaption>${admin ? `<details><summary>Kelola foto</summary>${form("asset", input("Nama foto", "title", 190, m.title) + `<label>Kredit foto<input name="credit" maxlength="90" value="${esc(m.credit)}"></label>` + button("Simpan", "edit") + button("Keluarkan", "remove", "btn red", "Keluarkan foto dari pustaka? Berkas tetap tersedia untuk pemulihan cadangan."), "form", m.id)}</details>` : ""}</figure>`) || empty}</div>`
    );
  }
  function permissions(u) {
    if (u.role !== "redaksi") return "";
    return `<details class="panel"><summary>Profil dan izin · ${esc(u.name)}</summary>${form(
      "permissions",
      input("Nama tampilan", "name", 60, u.name) +
        `<label>Bio penulis<input name="bio" maxlength="250" value="${esc(u.bio)}"></label>` +
        map(
          [
            ["submit", "Ajukan berita dan koreksi"],
            ["upload", "Unggah foto"],
            ["assign", "Terima penugasan warga"],
          ],
          ([k, t]) => check(k, t, u.rights[k]),
        ) +
        "<small>Mencabut izin penugasan mengembalikan laporan ke Admin. Akun harus masuk ulang setelah perubahan.</small>" +
        confirm(
          "Simpan hak akses",
          "",
          "Perbarui akun dan akhiri semua sesinya?",
        ),
      "form liveForm",
      u.id,
    )}</details>`;
  }
  function backups() {
    const label = (k) => {
      const [, type, stamp] = k.split(".")[0].split("-");
      return stamp
        ? (type === "manual"
            ? "Manual"
            : type === "daily"
              ? "Otomatis"
              : "Sebelum pemulihan") +
            " · " +
            date(Number(stamp))
        : "Cadangan";
    };
    return `<section class="panel"><h3>Cadangan basis data</h3><p>Cadangan mencakup berita, laporan, komentar, pengaturan, pustaka dan statistik. Berkas foto disimpan terpisah. Sistem menyimpan hingga 31 cadangan otomatis harian.</p>${form("snapshot", button("Buat cadangan", "create"), "actions")}</section>
 <section class="panel"><h3>Pemulihan</h3><p>Akun, izin, riwayat keamanan dan log aktivitas saat ini dipertahankan. Semua sesi akan berakhir. Sebelum memulihkan, sistem menyimpan salinan pengaman.</p>${map(db.backups || [], (key) => `<details class="restorePoint"><summary>${label(key)}</summary>${form("snapshot", `<input type="hidden" name="copy" value="${esc(key)}"><label>Kata sandi Admin<input type="password" name="current" required autocomplete="current-password"></label><label>Ketik PULIHKAN<input name="confirm" required pattern="PULIHKAN" autocomplete="off"></label>` + button("Pulihkan basis data", "restore", "btn red", "Ganti data editorial dengan cadangan ini dan akhiri semua sesi?"), "form")}</details>`) || "<p>Belum ada cadangan.</p>"}</section>`;
  }
  function flash() {
    const list = db.stories.filter((s) => s.hasLive);
    const f = cfg.flash || {};
    return form(
      "flash",
      `<h3>Berita mendesak</h3><p>${cfg.breaking ? (f.end && f.end <= Date.now() ? "Berakhir" : f.start > Date.now() ? "Terjadwal" : "Aktif") : "Nonaktif"}</p><label>Artikel tayang<select name="breaking">${opt(0, "Nonaktif", cfg.breaking)}${map(list, (s) => opt(s.id, s.live.title, cfg.breaking))}</select></label>${input("Label", "label", 35, f.label || "Berita mendesak")}${when("start", "Mulai", f.start)}${when("end", "Selesai", f.end)}
 <small>Kosongkan waktu mulai agar langsung tampil. Kosongkan waktu selesai untuk menonaktifkan secara manual.</small>${confirm("Simpan pengaturan", "", "Perbarui berita mendesak di beranda?")}`,
      "panel form liveForm",
    );
  }
  function notices() {
    return `<section class="panel"><div class="flex"><h3>Kabar redaksi</h3>${db.alerts.some((a) => !a.read) ? form("readAlerts", button("Tandai semua dibaca"), "actions") : ""}</div>${map(db.alerts, (a) => `<a class="deviceLine" href="${esc(a.url)}"><div>${a.read ? "" : '<b class="state green">Baru</b> '}${esc(a.text)}<br><small>${date(a.time)}</small></div></a>`) || "<p>Belum ada notifikasi. Informasi penugasan dan keputusan naskah akan tampil di sini.</p>"}</section>`;
  }
  const batch = () =>
    form(
      "batch",
      `<label class="pickStory"><input type="checkbox" id="batchAll"> Semua</label><input name="selection" hidden><label>Tindakan<select name="operation"><option value="Revisi">Minta revisi</option><option value="Arsip">Arsipkan</option><option value="Draf">Pulihkan arsip</option></select></label><input name="note" maxlength="600" placeholder="Catatan untuk penulis" aria-label="Catatan untuk penulis">${button("Terapkan (0)", "", "btn", "Jalankan tindakan pada semua berita pilihan? Pengarsipan akan menariknya dari portal.")}`,
      "actions batchForm",
    );
  let sheets;
  function statistics() {
    const a = db.analytics;
    const fmt = (n) => n.toLocaleString("id-ID");
    const g = ["week", "month"].includes(q.get("grup")) ? q.get("grup") : "day";
    const period = [
      ["day", "Harian"],
      ["week", "Mingguan"],
      ["month", "Bulanan"],
    ];
    const dates = (day) => day.split("-").reverse().join("/");
    const label = (r) =>
      dates(r.start) + (r.end !== r.start ? " – " + dates(r.end) : "");
    const sum = a.timeline.reduce((v, r) => v + r.hits, 0);
    const max = Math.max(...a.timeline.map((r) => r.hits), 1);
    const group = (key, lookup) => {
      const stats = new Map();
      for (const story of a.articles) {
        const row = stats.get(story[key]) || [lookup(story[key]), 0, 0];
        if (story.live) row[1]++;
        row[2] += story.hits;
        stats.set(story[key], row);
      }
      return [...stats.values()].sort((a, b) => b[2] - a[2]);
    };
    const summary = [
      ["Tayangan", sum],
      ["Berita tayang", a.articles.filter((s) => s.live).length],
    ];
    if (admin) summary.unshift(["Pengunjung unik", a.readers]);
    sheets = [
      ["Ringkasan", ["Periode " + a.days + " hari", "Jumlah"], summary],
      [
        "Kunjungan",
        ["Periode WITA", "Tayangan", ...(admin ? ["Pengunjung unik"] : [])],
        a.timeline.map((r) => [
          label(r),
          r.hits,
          ...(admin ? [r.readers] : []),
        ]),
      ],
      ...(admin
        ? [["Penulis", ["Nama", "Tayang", "Tayangan"], group("author", who)]]
        : []),
      [
        "Kanal",
        ["Kanal", "Tayang", "Tayangan"],
        group("channel", (n) => db.channels[n - 1]),
      ],
      [
        "Artikel",
        ["Judul", "Penulis", "Kanal", "Tayangan"],
        a.articles
          .sort((a, b) => b.hits - a.hits)
          .map((s) => [
            s.title,
            who(s.author),
            db.channels[s.channel - 1],
            s.hits,
          ]),
      ],
    ];
    const table = ([heading, headers, rows]) =>
      `<section class="panel statsTable"><h3>${heading}</h3><div><table><thead><tr>${map(headers, (x) => `<th scope="col">${esc(x)}</th>`)}</tr></thead><tbody>${map(rows, (row) => `<tr>${map(row, (x) => `<td>${typeof x === "number" ? fmt(x) : esc(x)}</td>`)}</tr>`)}</tbody></table>${rows.length ? "" : empty}</div></section>`;
    return `<div class="flex reportActions"><form class="actions"><select name="hari" aria-label="Rentang waktu">${map([7, 30, 90], (n) => opt(n, n + " hari", a.days))}</select><select name="grup" aria-label="Kelompok waktu">${map(period, ([v, t]) => opt(v, t, g))}</select>${button("Terapkan")}</form>
 <div class="actions"><button type="button" class="btn light" data-export="xlsx">Excel</button><button type="button" class="btn light" data-export="pdf">PDF</button></div></div>
 <section class="panel"><small>${dates(a.timeline[0].start)} – ${dates(a.timeline.at(-1).end)} WITA</small><div class="figures">${map(summary, ([k, v]) => `<div><small>${k}</small><strong>${fmt(v)}</strong></div>`)}</div>
 <div class="hitChart" aria-hidden="true">${map(a.timeline, (r) => `<span title="${label(r)} · ${r.hits} tayangan" style="height:${Math.max(2, (100 * r.hits) / max)}%"></span>`)}</div>
 <small>${admin ? "Pengunjung unik diperkirakan per browser pada portal publik. Riwayat sebelum fitur aktif tidak dihitung. " : ""}Tayangan artikel mengecualikan sesi tim. Tayang menunjukkan jumlah artikel yang masih dapat dibaca.</small></section>${map(sheets.slice(1), table)}`;
  }
  function setup() {
    const f = $("[data-op=batch]");
    if (f) {
      const picks = [...document.querySelectorAll("[data-select-story]")];
      const sync = () => {
        const selected = picks.filter((i) => i.checked);
        f.elements.selection.value = selected.map((x) => x.value).join(",");
        $("#batchAll").checked = selected.length === picks.length;
        $("#batchAll").indeterminate =
          selected.length > 0 && selected.length < picks.length;
        f.querySelector(".btn").disabled = !selected.length;
        f.querySelector(".btn").textContent =
          "Terapkan (" + selected.length + ")";
      };
      picks.forEach((i) => (i.onchange = sync));
      $("#batchAll").onchange = (e) => {
        picks.forEach((i) => (i.checked = e.target.checked));
        sync();
      };
      sync();
    }
    document.querySelectorAll("[data-export]").forEach(
      (b) =>
        (b.onclick = async () => {
          b.disabled = true;
          try {
            const { download } = await import("/assets/reports.js");
            await download(sheets, b.dataset.export, db.analytics.days);
          } catch (e) {
            toast("Laporan belum dapat diunduh. Coba lagi.");
          } finally {
            b.disabled = false;
          }
        }),
    );
  }
  return {
    allow,
    when,
    permissions,
    batch,
    setup,
    panel: (k) =>
      ({
        media,
        statistik: statistics,
        aktivitas: log,
        cadangan: backups,
        mendesak: flash,
        notifikasi: notices,
      })[k](),
  };
}
