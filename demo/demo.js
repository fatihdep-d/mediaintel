(() => {
  const $ = (s) => document.querySelector(s),
    key = "mediaintel-demo-v1",
    now = Date.now(),
    p = location.pathname.replace(/\/+$/, "") || "/",
    q = new URLSearchParams(location.search);
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const icon = (k) => seed.icons[k],
    map = (list, f) => list.map(f).join(""),
    find = (list, id) => list.find((x) => x.id === Number(id)),
    next = (list) => Math.max(0, ...list.map((x) => x.id)) + 1;
  function initial() {
    return {
      tag: "Portal Berita Indonesia",
      channels: [...seed.channels],
      users: [
        { id: 1, name: "Admin Demo", role: "admin", active: true },
        { id: 2, name: "Redaksi Demo", role: "redaksi", active: true },
      ],
      stories: seed.articles.map(([channel, image, title, ...body], i) => ({
        id: i + 1,
        channel,
        image: `/assets/${image}.jpg`,
        title,
        body: body.join("\n\n"),
        author: 2,
        status: i === 11 ? "Tinjauan" : i === 12 ? "Draf" : "Terbit",
        time: now - (12 + i * 23) * 60000,
        updated: now - (12 + i * 23) * 60000,
        views: seed.views[i],
      })),
      reports: [
        {
          id: 1,
          name: "Warga Makassar",
          title: "Jalan rusak dekat pasar",
          location: "Makassar",
          body: "Terdapat beberapa lubang di jalan masuk pasar. Mohon ditinjau oleh redaksi.",
          time: now,
          status: "Baru",
        },
      ],
      comments: [
        {
          id: 1,
          story: 1,
          name: "Dina",
          body: "Apakah ada jadwal kunjungan untuk akhir pekan?",
          approved: false,
        },
      ],
    };
  }
  let db = JSON.parse(localStorage.getItem(key) || "null") || initial();
  const save = () => localStorage.setItem(key, JSON.stringify(db));
  for (const s of db.stories)
    if (s.status === "Terjadwal" && s.time <= now) s.status = "Terbit";
  save();
  const user = db.users.find(
      (u) => u.active && u.id === Number(sessionStorage.miRole),
    ),
    admin = user?.role === "admin";
  const published = db.stories
    .filter((s) => s.status === "Terbit")
    .sort((a, b) => b.time - a.time);
  const date = (
    t,
    opts = {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
  ) =>
    new Date(t).toLocaleString("id-ID", {
      ...opts,
      timeZone: "Asia/Makassar",
    }) + " WITA";
  const ago = (t) => {
    const m = Math.floor((now - t) / 60000);
    return m < 1
      ? "Baru saja"
      : m < 60
        ? m + " menit lalu"
        : m < 1440
          ? Math.floor(m / 60) + " jam lalu"
          : Math.floor(m / 1440) + " hari lalu";
  };
  const ch = (s) => esc(db.channels[s.channel - 1]),
    author = (s) => esc(find(db.users, s.author)?.name),
    link = (s) => `/berita/?id=${s.id}`,
    img = (s) => `<img src="${esc(s.image)}" alt="">`;
  const logo = `<a class="logo" href="/"><svg class="brandMark" viewBox="0 0 64 60" aria-hidden="true"><use href="/assets/mi.svg?v=2#mark"/></svg><span>Media<em>Intelektual</em><small>${esc(db.tag)}</small></span></a>`;
  const bar = `<div class="demoBar"><span>Demo · Data contoh di browser ini</span>${user ? '<a href="/ruang">Dashboard</a>' : ""}<a href="/admin">Admin</a><a href="/redaksi">Redaksi</a><button id="reset">Reset demo</button></div>`;
  const msg = sessionStorage.miNotice
    ? `<p class="notice">${esc(sessionStorage.miNotice)}</p>`
    : "";
  delete sessionStorage.miNotice;
  const file = `<label>Foto pendukung (opsional)<input type="file" name="foto" accept="image/jpeg,image/png,image/webp"><small>JPG, PNG atau WebP · Maksimal 3 MB dan 6000 × 6000 piksel.</small></label><img class="cover" hidden id="preview" alt="Pratinjau">`;
  const search = q.get("q") || "",
    kanal = Number(q.get("kanal"));
  const options = (a, v) =>
    map(a, (x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`);
  const channels = (v) =>
    map(
      db.channels,
      (x, i) =>
        `<option value="${i + 1}" ${v === i + 1 ? "selected" : ""}>${esc(x)}</option>`,
    );
  const nav = (limit) =>
    map(
      db.channels.slice(0, limit),
      (x, i) =>
        `<a class="${kanal === i + 1 ? "active" : ""}" href="/?kanal=${i + 1}">${esc(x)}</a>`,
    );
  function portal(body) {
    return `<header><div class="wrap mast">${logo}<div class="tools"><span class="today">${date(now, { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).replace(" WITA", "")}</span><a class="btn red" href="/lapor">${icon("megaphone")} <span>Lapor<span class="wide"> Kejadian</span></span></a><button class="square" data-theme aria-label="Ganti tema">${icon("moon")}</button></div></div>
<nav><div class="wrap nav"><button data-toggle="kanal" aria-label="Semua kanal">${icon("menu")}</button>
<div class="links"><a class="${p === "/" && !q.size ? "active" : ""}" href="/">Terkini</a>${nav(6)}<a class="${q.has("indeks") && !kanal ? "active" : ""}" href="/?indeks=1">Indeks</a></div>
<button data-toggle="cari" aria-label="Cari berita">${icon("search")}</button><a href="/?simpan=" data-saved aria-label="Berita tersimpan">${icon("bookmark")}</a></div></nav>
<div id="kanal" class="wrap drawer" hidden>${nav()}<a href="/?indeks=1">Indeks berita</a><a href="/lapor">Laporan warga</a></div>
<form id="cari" class="wrap search" action="/" ${q.has("q") ? "" : "hidden"}>${icon("search")}<input type="search" name="q" value="${esc(search)}" placeholder="Cari berita, topik, atau lokasi…" maxlength="90"><button class="btn">Cari</button></form>
<div class="line"><div class="wrap ticker"><strong>Headline<span class="wide"> Hari Ini</span></strong><div class="strip">${map(published.slice(0, 4), (s) => `<a href="${link(s)}"><b>${ch(s)}</b>${esc(s.title)}</a>`)}</div></div></div>
<div class="line"><div class="wrap chips"><b>Topik</b>${map(["Makassar", "BMKG", "Sulawesi", "Toraja", "Wisata", "Sepak Bola", "Pendidikan"], (t) => `<a href="/?q=${encodeURIComponent(t)}">#${t.replaceAll(" ", "")}</a>`)}</div></div></header>
<main class="wrap main">${body}</main><footer><div class="wrap">
<div class="footer-grid">
 <div class="footer-brand">${logo}<p>Portal berita Makassar dan Sulawesi Selatan.</p></div>
 ${seed.footerLinks}
</div>
<div class="footer-end"><span>© ${new Date(now).getFullYear()} MediaIntelektual</span><span>Demo · Berita dan statistik awal merupakan data contoh.</span><a href="#atas">Kembali ke atas <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></a></div>
</div></footer>`;
  }
  function popular(story) {
    const list = published
      .filter((s) => s !== story)
      .sort(
        (a, b) =>
          (b.channel === story?.channel) - (a.channel === story?.channel) ||
          b.views - a.views,
      );
    return `<div class="rail"><aside class="popular"><h2>${story ? "Berita Terkait" : "Terpopuler"}</h2>${map(list.slice(0, 5), (s, i) => `<a href="${link(s)}"><strong>${i + 1}</strong><div><h3>${esc(s.title)}</h3><small>${ch(s)}</small></div></a>`)}</aside><aside class="ad-slot ad-rail" data-ad-slot="sidebar" aria-label="Iklan"><span>Iklan</span></aside></div>`;
  }
  function home() {
    const saved = q.has("simpan"),
      home = !saved && !kanal && !q.has("q") && !q.has("indeks"),
      lead = published.slice(0, 5);
    const list = published.filter(
      (s) =>
        (!kanal || s.channel === kanal) &&
        (!saved || q.get("simpan").split(",").includes(String(s.id))) &&
        [s.title, s.body, db.channels[s.channel - 1]]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    );
    const heading = saved
      ? "Berita tersimpan"
      : kanal
        ? esc(db.channels[kanal - 1])
        : home
          ? "Berita Terkini"
          : q.has("q")
            ? `Hasil pencarian “${esc(search)}”`
            : "Indeks berita";
    const start = home ? 0 : Math.max(0, (Number(q.get("page") || 1) - 1) * 10),
      end = start + (home ? 7 : 10);
    function page(n) {
      const params = new URLSearchParams(q);
      params.set("page", n);
      return "/?" + esc(params);
    }
    return portal(`${
      home && lead.length
        ? `<div class="columns hero"><section class="slides" aria-label="Berita utama">${map(lead, (s, i) => `<a class="slide" href="${link(s)}" ${i ? "hidden" : ""}>${img(s)}<div class="heroText"><span class="badge">${ch(s)}</span><h1>${esc(s.title)}</h1><span class="meta">${icon("clock-3")} ${ago(s.time)} <i>·</i> ${author(s)}</span></div></a>`)}
<div class="dots">${map(lead, (_, i) => `<button data-slide="${i}" aria-label="Berita utama ${i + 1}" class="${i ? "" : "on"}"></button>`)}</div></section>
<aside class="picks"><h2>Sorotan Redaksi</h2>${map(lead.slice(1), (s) => `<a class="pick" href="${link(s)}">${img(s)}<div><b>${ch(s)}</b><h3>${esc(s.title)}</h3><small>${ago(s.time)}</small></div></a>`)}</aside></div>
<aside class="ad-slot ad-banner" data-ad-slot="home-banner" aria-label="Iklan"><span>Iklan</span></aside>`
        : ""
    }
${home ? "" : `<div class="crumb"><a href="/">Beranda</a> / ${heading}</div>`}
<div class="columns"><section>${home ? `<h2>${heading}</h2>` : `<h1>${heading}</h1><div class="flex"><span>${list.length} berita</span>${saved ? "" : `<form class="tools" action="/"><input type="hidden" name="${q.has("q") ? "q" : "indeks"}" value="${esc(search)}"><select name="kanal"><option value="">Semua kanal</option>${channels(kanal)}</select><button class="btn">Terapkan</button></form>`}</div>`}
${map(list.slice(start, end), (s) => `<article class="row"><a href="${link(s)}">${img(s)}</a><div><b>${ch(s)}</b><h3><a href="${link(s)}">${esc(s.title)}</a></h3><p>${esc(s.body.slice(0, 114))}${s.body.length > 114 ? "…" : ""}</p><small>${date(s.time)}</small></div><button class="save" data-save="${s.id}" aria-label="Simpan berita">${icon("bookmark")}</button></article>`) || `<div class="empty"><h3>${saved ? "Belum ada berita tersimpan" : "Berita tidak ditemukan"}</h3><button class="btn" data-again>Cari lagi</button></div>`}
<div class="flex pages">${start ? `<a href="${page(start / 10)}">← Sebelumnya</a>` : ""}${end < list.length ? `<a class="btn" href="${home ? "/?indeks=1" : page(end / 10 + 1)}">${home ? "Lihat semua berita" : "Selanjutnya"} ${icon("arrow-right")}</a>` : ""}</div></section>${popular()}</div>`);
  }

  const input = (label, name, max = 60, value = "") =>
    `<label>${label}<input name="${name}" maxlength="${max}" required value="${esc(value)}"></label>`;
  const area = (label, min, max, rows, value = "") =>
    `<label>${label}<textarea name="body" minlength="${min}" maxlength="${max}" rows="${rows}" required>${esc(value)}</textarea></label>`;
  const form = (op, body, cls = "form", id = "") =>
    `<form method="post" data-op="${op}" data-id="${id}" class="${cls}">${body}</form>`;
  const button = (text, val = "", cls = "btn", confirm = "") =>
    `<button class="${cls}" value="${val}" ${confirm ? `data-confirm="${confirm}"` : ""}>${text}</button>`;
  function article(s) {
    if (!s)
      return portal('<h1>Berita tidak tersedia</h1><a href="/">← Beranda</a>');
    s.views++;
    save();
    document.title = s.title + " | MediaIntelektual";
    const comments = db.comments.filter((c) => c.story === s.id && c.approved);
    return portal(`<div class="crumb"><a href="/">Beranda</a> / <a href="/?kanal=${s.channel}">${ch(s)}</a></div>
<div class="columns"><article class="article"><b>${ch(s)}</b><h1>${esc(s.title)}</h1><p>${author(s)} &nbsp; · &nbsp; ${date(s.time)}</p>
<div class="actions"><button data-size="-1">A−</button><button data-size="1">A+</button><button data-font>Serif</button><button data-focus>${icon("focus")} <span>Fokus</span></button><button data-save="${s.id}">${icon("bookmark")} Simpan</button><button data-share>${icon("share-2")} Bagikan</button></div>
<img class="cover" src="${esc(s.image)}" alt=""><small>Ilustrasi · MediaIntelektual</small><div class="copy">${map(s.body.split(/\n\s*\n/), (t) => `<p>${esc(t)}</p>`)}</div>
<div id="komentar"><h2>Komentar (${comments.length})</h2>${msg}${map(comments, (c) => `<p><strong>${esc(c.name)}</strong><br>${esc(c.body)}</p>`)}
${form("comment", input("Nama", "name") + area("Tanggapan", 3, 1000, 3) + button(icon("send") + " Kirim komentar"), "form", s.id)}</div></article>${popular(s)}</div>`);
  }
  function report() {
    return portal(
      `<section class="narrow"><a href="/">← Beranda</a><h1>Lapor kejadian</h1><p>Simulasi laporan di browser ini. Gunakan data dan foto contoh saja.</p>${msg}${form("report", input("Nama pelapor", "name") + input("Judul laporan", "title", 150) + input("Lokasi kejadian", "location", 120) + area("Detail kejadian", 15, 4000, 6) + file + button(icon("send") + " Kirim laporan"))}</section>`,
    );
  }
  function login(role) {
    const team = db.users.filter((u) => u.role === role && u.active);
    return `<div class="login"><section class="scene"><div><b>MediaIntelektual</b><h1>Ruang kerja redaksi</h1><p>Kelola berita, tinjau laporan warga, dan atur jadwal penerbitan.</p></div></section><div class="entry">${logo}<h1>Masuk</h1><p>Simulasi ${role} · Gunakan data contoh saja.</p>${team.length ? form("login", `<label>Akun demo<select name="id">${map(team, (u) => `<option value="${u.id}">${esc(u.name)}</option>`)}</select></label>${button("Masuk " + icon("arrow-right"))}`) : "<p>Belum ada akun aktif.</p>"}<p><a href="/">← Kembali ke portal</a></p></div></div>`;
  }
  const reports = db.reports.filter((r) => admin || r.assignee === user?.id);
  const own = db.stories
    .filter((s) => admin || s.author === user?.id)
    .sort((a, b) => b.updated - a.updated);
  const statuses = [
    "Terbit",
    "Tinjauan",
    "Revisi",
    "Draf",
    "Terjadwal",
    "Arsip",
  ];
  const count = (k) => own.filter((s) => s.status === k).length;
  function summary() {
    const tasks = admin
      ? [
          ["tinjauan", count("Tinjauan"), "naskah menunggu tinjauan"],
          [
            "laporan",
            reports.filter((r) => r.status === "Baru").length,
            "laporan warga baru",
          ],
          [
            "komentar",
            db.comments.filter((c) => !c.approved).length,
            "komentar perlu diperiksa",
          ],
        ]
      : [
          ["berita?status=Revisi", count("Revisi"), "naskah perlu direvisi"],
          [
            "laporan",
            reports.filter((r) => r.status === "Ditugaskan").length,
            "laporan ditugaskan kepada Anda",
          ],
        ];
    const top = own
      .filter((s) => s.status === "Terbit")
      .sort((a, b) => b.views - a.views)
      .slice(0, 4);
    return `<p>Selamat datang, ${esc(user.name)}. Berikut ringkasan ${admin ? "aktivitas redaksi" : "berita Anda"}.</p>
<div class="stats">${map(statuses, (k) => `<a href="/ruang/berita?status=${k}">${k}<strong>${count(k)}</strong></a>`)}</div>
${
  tasks.some((t) => t[1])
    ? `<div class="panel attention"><h3>${icon("bell")} Perlu ditindaklanjuti</h3>${map(
        tasks.filter((t) => t[1]),
        ([to, n, t]) => `<a href="/ruang/${to}">${n} ${t} →</a>`,
      )}</div>`
    : ""
}
<div class="panel"><div class="flex"><h3>Tayangan berita</h3><strong>${own.reduce((n, s) => n + s.views, 0).toLocaleString("id-ID")} tayangan</strong></div>
${map(top, (s) => `<div class="chart"><a href="${link(s)}">${esc(s.title.slice(0, 43))}${s.title.length > 43 ? "…" : ""}</a><progress value="${s.views}" max="${top[0].views || 1}"></progress><small>${s.views}</small></div>`)}
<small>Angka awal adalah data demo. Setiap pembukaan artikel menambah satu tayangan.</small></div><div class="flex"><h2>Berita terbaru</h2><a href="/ruang/berita">Lihat semua →</a></div>`;
  }
  function section(page) {
    switch (page) {
      case "laporan":
        return (
          map(
            reports,
            (
              r,
            ) => `<section class="panel"><b>LP-${r.id} · ${esc(r.status)}</b><h3>${esc(r.title)}</h3><small>${esc(r.name)} · ${esc(r.location)} · ${date(r.time)}</small><p>${esc(r.body)}</p>${r.image ? img(r) : ""}
${
  admin
    ? form(
        "assign",
        `<select name="status">${options(["Diperiksa", "Ditugaskan", "Selesai", "Ditolak"], r.status)}</select><select name="assignee"><option value="">Pilih penulis</option>${map(
          db.users.filter((u) => u.role === "redaksi" && u.active),
          (u) =>
            `<option value="${u.id}" ${r.assignee === u.id ? "selected" : ""}>${esc(u.name)}</option>`,
        )}</select>${button("Perbarui")}`,
        "actions",
        r.id,
      )
    : ""
}
<a class="btn light" href="/ruang/tulis?laporan=${r.id}">Tulis berita dari laporan</a></section>`,
          ) || '<div class="empty">Belum ada laporan.</div>'
        );
      case "komentar":
        return (
          map(
            db.comments,
            (c) =>
              `<section class="panel"><b>${c.approved ? "Tampil" : "Menunggu tinjauan"}</b><h3>${esc(find(db.stories, c.story)?.title)}</h3><p>${esc(c.name)} — ${esc(c.body)}</p>${form("moderate", button(c.approved ? "Sembunyikan" : "Setujui", "toggle") + button("Hapus", "delete", "btn red", "Hapus komentar ini?"), "actions", c.id)}</section>`,
          ) || "<p>Belum ada komentar.</p>"
        );
      case "kanal":
        return `<div class="panel"><h3>Kanal aktif</h3><div class="drawer">${nav()}</div>${form("channel", '<input name="name" required maxlength="28" placeholder="Nama kanal baru">' + button("Tambah kanal"), "actions")}</div>`;
      case "tim":
        return (
          map(
            db.users,
            (u) =>
              `<div class="panel flex"><div><strong>${esc(u.name)}</strong> · ${u.role}<br><small>${u.active ? "Aktif" : "Nonaktif"}</small></div>${u.role === "redaksi" ? form("toggle", button(u.active ? "Nonaktifkan" : "Aktifkan", "", "btn light", "Ubah akses akun ini?"), "", u.id) : ""}</div>`,
          ) +
          form(
            "team",
            "<h3>Tambah penulis</h3>" +
              input("Nama akun demo", "name") +
              button("Buat akun redaksi"),
            "panel form",
          )
        );
      case "pengaturan":
        return form(
          "settings",
          input("Teks di bawah logo", "tag", 45, db.tag) +
            button("Simpan perubahan"),
          "panel form",
        );
      default: {
        const filter = page === "tinjauan" ? "Tinjauan" : q.get("status");
        const list =
          page === "ringkasan"
            ? own.slice(0, 5)
            : own.filter(
                (s) =>
                  (!filter || s.status === filter) &&
                  s.title.toLowerCase().includes(search.toLowerCase()),
              );
        return (
          (page === "ringkasan"
            ? summary()
            : page === "berita"
              ? `<form class="actions"><input name="q" placeholder="Cari judul berita" value="${esc(search)}"><select name="status"><option value="">Semua status</option>${options(statuses, filter)}</select>${button("Filter")}</form>`
              : "") +
          (map(
            list,
            (s) =>
              `<section class="panel"><div class="storyLine">${img(s)}<div><b>${ch(s)} · ${s.status}</b><h3><a href="/ruang/tulis/?id=${s.id}">${esc(s.title)}</a></h3><small>${author(s)} · ${s.time ? date(s.time) : ago(s.updated)}</small></div><a class="btn light" href="/ruang/tulis/?id=${s.id}">${admin && s.status === "Tinjauan" ? "Tinjau" : "Buka"} →</a></div>${s.note ? `<p>Catatan admin — ${esc(s.note)}</p>` : ""}</section>`,
          ) || '<div class="empty">Belum ada berita yang sesuai.</div>')
        );
      }
    }
  }
  function desk(page) {
    const menu = [
      ["ringkasan", "layout-dashboard", "Dashboard"],
      ["berita", "newspaper", "Berita"],
      ["laporan", "megaphone", "Laporan warga"],
      ["tinjauan", "file-text", "Tinjauan"],
      ["komentar", "message-square", "Komentar"],
      ["kanal", "tags", "Kanal"],
      ["tim", "users", "Tim redaksi"],
      ["pengaturan", "settings", "Pengaturan"],
    ].slice(0, admin ? 8 : 3);
    const title = menu.find((m) => m[0] === page)?.[2];
    return `<div class="workspace"><aside class="side">${logo}<div class="who"><strong>${esc(user.name)}</strong><small>${admin ? "Administrator" : "Redaksi"}</small></div>
<nav>${map(menu, ([k, i, t]) => `<a href="/ruang/${k}" class="${page === k ? "on" : ""}">${icon(i)} ${t}</a>`)}</nav><a href="/">${icon("arrow-left")} Buka portal</a>${form("logout", button(icon("log-out") + " Keluar", "", ""), "")}</aside>
<main class="board"><div class="flex"><div><b>MediaIntelektual / ${admin ? "Admin" : "Redaksi"}</b><h1>${title || "Halaman tidak tersedia"} ${page === "ringkasan" ? user.role : ""}</h1></div><a class="btn" href="/ruang/tulis">${icon("pen-line")} Tulis berita</a></div>${msg}${title ? section(page) : ""}</main></div>`;
  }

  function edit(id) {
    const s = find(own, id),
      r = find(reports, q.get("laporan"));
    if (id && !s) return desk("missing");
    const editable =
      !s ||
      (admin ? s.status !== "Arsip" : ["Draf", "Revisi"].includes(s.status));
    const when =
      s?.status === "Terjadwal"
        ? new Date(s.time + 28800000).toISOString().slice(0, 16)
        : "";
    const actions =
      button("Simpan draf", "Draf", "light") +
      (admin
        ? button("Jadwalkan", "Terjadwal", "light") +
          button(
            "Terbitkan",
            "Terbit",
            "btn",
            "Terbitkan berita ini di portal sekarang?",
          )
        : button("Ajukan ke admin", "Tinjauan"));
    return `<div class="paper"><section class="narrow"><div class="flex"><a href="/ruang/berita">← Daftar berita</a><a href="/ruang">Dashboard</a></div>
<h1>${s ? "Naskah" : "Tulis"} berita</h1>${msg}
${r ? `<p class="notice">LP-${r.id} · ${esc(r.location)} — ${esc(r.body)} Verifikasi informasi sebelum menerbitkan.</p>` : ""}
${s ? `<b>${s.status}</b>${s.note ? `<p>Catatan admin — ${esc(s.note)}</p>` : ""}${s.status === "Terbit" ? `<a href="${link(s)}"> · Lihat di portal ↗</a>` : ""}<img class="cover" src="${esc(s.image)}" alt="">` : ""}
${form("save", input("Judul berita", "title", 190, s?.title || r?.title) + `<label>Kanal<select name="channel" required>${channels(s?.channel)}</select></label>` + area("Isi berita", 30, 40000, 12, s?.body) + (editable ? file + (admin ? `<label>Waktu terbit (WITA)<input type="datetime-local" name="when" value="${when}"><small>Isi tanggal dan jam hanya untuk Jadwalkan. Tombol Terbitkan langsung menayangkan berita.</small></label>` : "") + `<div class="actions">${actions}</div>` : ""), "form", s?.id)}
${s && admin ? "<hr>" + form("status", (s.status === "Tinjauan" ? '<label>Catatan untuk penulis<textarea name="note" maxlength="600"></textarea></label>' + button("Kembalikan untuk revisi", "Revisi", "btn light") : "") + (s.status === "Arsip" ? button("Pulihkan ke draf", "Draf") + button("Hapus permanen", "Hapus", "btn red", "Hapus berita dan komentarnya secara permanen?") : button("Arsipkan berita", "Arsip", "btn red", "Arsipkan dan keluarkan dari portal?")), "form", s.id) : ""}</section></div>`;
  }
  function route() {
    const [, root, page, id] = p.split("/");
    if (p === "/") return home();
    if (p === "/lapor") return report();
    if (root === "berita") return article(find(published, page || q.get("id")));
    if (root === "admin" || root === "redaksi") return login(root);
    if (root === "ruang")
      return !user
        ? login("redaksi")
        : page === "tulis"
          ? edit(id || q.get("id"))
          : desk(page || "ringkasan");
    return portal('<h1>Halaman tidak ditemukan</h1><a href="/">Beranda</a>');
  }
  document.body.innerHTML = bar + route();
  if ($("[data-op=save]") && !$("[data-op=save] button"))
    for (const field of $("[data-op=save]").elements) field.disabled = true;
  $("#reset").onclick = () => {
    if (
      !confirm(
        "Kembalikan data contoh dan hapus semua perubahan demo di browser ini?",
      )
    )
      return;
    for (const k of [key, "mi.saved", "mi.mode"]) localStorage.removeItem(k);
    delete sessionStorage.miRole;
    location.assign("/");
  };
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
  async function photo(f) {
    if (!f?.size) return "";
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
      f.size > 3145728
    )
      throw Error("Pilih JPG, PNG atau WebP hingga 3 MB.");
    const bmp = await createImageBitmap(f);
    const size = Math.max(bmp.width, bmp.height);
    if (size > 6000) throw Error("Ukuran maksimal 6000 × 6000 piksel.");
    const canvas = document.createElement("canvas"),
      ratio = Math.min(1, 1200 / size);
    canvas.width = Math.max(1, Math.round(bmp.width * ratio));
    canvas.height = Math.max(1, Math.round(bmp.height * ratio));
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return canvas.toDataURL("image/jpeg", 0.75);
  }
  if ($("[name=foto]"))
    $("[name=foto]").onchange = async (e) => {
      const preview = $("#preview");
      preview.hidden = true;
      try {
        const data = await photo(e.target.files[0]);
        if (data) {
          preview.src = data;
          preview.hidden = false;
        }
      } catch (err) {
        e.target.value = "";
        alert(err.message);
      }
    };
  async function submit(e) {
    const f = e.target;
    if (e.defaultPrevented || !f.dataset.op) return;
    e.preventDefault();
    const id = Number(f.dataset.id),
      action = e.submitter?.value,
      d = Object.fromEntries(new FormData(f)),
      op = f.dataset.op;
    let target = p,
      notice = "Perubahan disimpan.";
    try {
      if (op === "login") {
        sessionStorage.miRole = d.id;
        location.assign("/ruang");
        return;
      }
      if (op === "logout") {
        delete sessionStorage.miRole;
        location.assign("/");
        return;
      }
      const image = await photo(d.foto);
      if (localStorage.getItem(key) !== JSON.stringify(db))
        throw Error(
          "Data berubah di tab lain. Muat ulang halaman sebelum menyimpan.",
        );
      if (!admin && !["report", "comment", "save"].includes(op))
        throw Error("Khusus admin.");
      for (const k of ["name", "title", "body", "tag"])
        if (k in d && !d[k].trim()) throw Error("Lengkapi semua kolom wajib.");
      const time = Date.now();
      switch (op) {
        case "comment":
          db.comments.unshift({
            id: next(db.comments),
            story: id,
            body: d.body,
            name: d.name,
            approved: false,
          });
          notice = "Komentar menunggu persetujuan admin.";
          target = location.pathname + location.search + "#komentar";
          break;
        case "report":
          db.reports.unshift({
            id: next(db.reports),
            name: d.name,
            title: d.title,
            location: d.location,
            body: d.body,
            time,
            image,
            status: "Baru",
          });
          notice = "Laporan masuk ke dashboard admin demo.";
          break;
        case "assign":
          if (d.status === "Ditugaskan" && !d.assignee)
            throw Error("Pilih penulis terlebih dahulu.");
          Object.assign(find(db.reports, id), {
            status: d.status,
            assignee: Number(d.assignee),
          });
          break;
        case "moderate": {
          const c = find(db.comments, id);
          if (action === "delete")
            db.comments = db.comments.filter((x) => x !== c);
          else c.approved = !c.approved;
          break;
        }
        case "channel":
          if (
            db.channels.some(
              (x) => x.toLowerCase() === d.name.trim().toLowerCase(),
            )
          )
            throw Error("Kanal sudah ada.");
          db.channels.push(d.name.trim());
          break;
        case "team":
          db.users.push({
            id: next(db.users),
            name: d.name,
            role: "redaksi",
            active: true,
          });
          break;
        case "toggle": {
          const u = find(db.users, id);
          u.active = !u.active;
          break;
        }
        case "settings":
          db.tag = d.tag;
          break;
        case "save": {
          const s = id
            ? find(own, id)
            : { id: next(db.stories), author: user.id, views: 0 };
          if (
            !s ||
            s.status === "Arsip" ||
            (!admin &&
              ((id && !["Draf", "Revisi"].includes(s.status)) ||
                !["Draf", "Tinjauan"].includes(action)))
          )
            throw Error("Naskah ini tidak dapat diubah.");
          const scheduled = Date.parse(d.when + "+08:00");
          if (action === "Terjadwal" && !(scheduled > time))
            throw Error("Pilih waktu mendatang dalam WITA.");
          Object.assign(s, {
            title: d.title,
            body: d.body,
            channel: Number(d.channel),
            image: image || s.image || "/assets/office.jpg",
            status: action || "Draf",
            time:
              action === "Terjadwal"
                ? scheduled
                : action === "Terbit"
                  ? time
                  : null,
            updated: time,
            note: "",
          });
          if (!id) db.stories.push(s);
          notice = "Berita disimpan dengan status " + s.status + ".";
          target = "/ruang/berita";
          break;
        }
        case "status":
          if (action === "Hapus") {
            db.stories = db.stories.filter((s) => s.id !== id);
            db.comments = db.comments.filter((c) => c.story !== id);
          } else
            Object.assign(find(db.stories, id), {
              status: action,
              updated: time,
              time: null,
              note: d.note || "",
            });
          target = "/ruang/berita";
          break;
      }
      save();
      sessionStorage.miNotice = notice;
      location.assign(target);
    } catch (err) {
      db = JSON.parse(localStorage.getItem(key)) || initial();
      alert(
        err.name === "QuotaExceededError"
          ? "Penyimpanan penuh. Coba foto lebih kecil."
          : err.message,
      );
      f.removeAttribute("aria-busy");
      if (e.submitter) e.submitter.style.pointerEvents = "";
    }
  }
  document.addEventListener("submit", submit);
})();
