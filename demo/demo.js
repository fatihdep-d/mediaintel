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

  // Keep edits and bookmarks intact when a returning visitor receives the expanded sample edition.
  if (!db.edition) {
    const base = Math.min(
      now,
      ...db.stories.filter((s) => s.time && s.id <= 11).map((s) => s.time),
    );
    seed.extra.forEach(([channel, image, title, ...paragraphs], i) => {
      const time = base - (2 + i) * 3600000;
      db.stories.push({
        id: Math.max(101 + i, next(db.stories)),
        channel,
        image: `/assets/${image}.jpg`,
        title,
        body: paragraphs.join("\n\n"),
        author: 2,
        status: "Terbit",
        time,
        updated: time,
        views: 178 - i * 9,
      });
    });
    db.edition = 2;
  }
  // Update only original, untouched examples. Preserve local authors' edits.
  if (db.edition < 3) {
    seed.extra.forEach(([channel, image, title, ...body], i) => {
      const s = find(db.stories, 101 + i);
      if (
        s?.title === title &&
        s.updated === s.time &&
        s.channel === channel &&
        s.image ===
          "/assets/" +
            [
              "coast",
              "city",
              "money",
              "port",
              "rain",
              "office",
              "coffee",
              "field",
              "library",
              "rice",
              "ball",
              "sea",
            ][i] +
            ".jpg" &&
        !s.local &&
        !s.credit &&
        !s.caption &&
        s.body === body.join("\n\n") &&
        s.image.startsWith("/assets/")
      )
        s.image = "/assets/" + image + ".jpg";
    });
    db.edition = 3;
  }
  const save = () => localStorage.setItem(key, JSON.stringify(db));
  for (const s of db.stories)
    if (s.status === "Terjadwal" && s.time <= now) s.status = "Terbit";
  const sampleOne = find(db.stories, 1);
  if (
    sampleOne &&
    !sampleOne.local &&
    !sampleOne.gallery &&
    sampleOne.title === seed.articles[0][2]
  )
    sampleOne.gallery = ["wave", "sea"];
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
    link = (s) =>
      reader.shareable(s) ? `/berita/${s.id}/` : `/berita/?id=${s.id}`,
    img = (s) => reader.picture(s);
  const logo = `<a class="logo" href="/"><svg class="brandMark" viewBox="0 0 64 60" aria-hidden="true"><use href="/assets/mi.svg?v=2#mark"/></svg><span>Media<em>Intelektual</em><small>${esc(db.tag)}</small></span></a>`;

  const msg = sessionStorage.miNotice
    ? `<p class="notice">${esc(sessionStorage.miNotice)}</p>`
    : "";
  delete sessionStorage.miNotice;
  const file = `<label>Foto pendukung (opsional)<span class="uploadBox">${icon("camera")} Pilih foto <span id="fileName">Belum ada foto</span><input type="file" name="foto" accept="image/jpeg,image/png,image/webp"></span><small>JPG, PNG atau WebP · Maksimal 3 MB dan 6000 × 6000 piksel.</small></label><img class="cover" hidden id="preview" alt="Pratinjau">`;
  const search = q.get("q") || "",
    kanal = Number(q.get("kanal")),
    activeChannel = p.startsWith("/berita")
      ? find(published, p.split("/")[2] || q.get("id"))?.channel
      : kanal;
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
      db.channels
        .slice(0, limit)
        .map((_, i) =>
          limit && i === limit - 1 && activeChannel > limit
            ? activeChannel
            : i + 1,
        ),
      (id) =>
        `<a class="${activeChannel === id ? "active" : ""}" href="/?kanal=${id}">${esc(db.channels[id - 1])}</a>`,
    );
  // Replace only known slots. User-provided text is escaped in logo and nav.
  function footerMarkup() {
    const slots = {
      "@include('logo')": logo,
      "@include('footer-channels')": nav(),
      "{{now()->year}}": new Date(now).getFullYear(),
    };
    return seed.footerLinks.replace(
      /@include\('(?:logo|footer-channels)'\)|\{\{now\(\)->year\}\}/g,
      (key) => slots[key],
    );
  }

  const toolsBtn = (id, title, glyph, cls = "") =>
    `<button type="button" class="${cls}" aria-label="${title}" data-panel="${id}" aria-haspopup="dialog">${icon(glyph)}</button>`;
  const closeBtn = `<button type="button" class="dismiss" data-close aria-label="Tutup">${icon("x")}</button>`;
  const demoMenu = `<button type="button" class="demoKey" data-panel="demo" aria-haspopup="dialog"><i></i> Demo ${icon("chevron-right")}</button>`;
  const sheet = (id, title, body, cls = "") =>
    `<dialog id="${id}" class="sheet ${cls}" aria-labelledby="${id}-label"><div class="sheetHead"><h2 id="${id}-label">${title}</h2>${closeBtn}</div>${body}</dialog>`;
  const reader = createReader({
    $,
    esc,
    icon,
    map,
    published,
    seed,
    sheet,
    toast,
  });
  const demoDialog = sheet(
    "demo",
    "Ruang demo",
    `<p>Berita dan statistik adalah contoh. Perubahan hanya tersimpan di browser ini.</p><details class="guide"><summary>Panduan singkat demo</summary><ol><li>Baca atau simpan berita. Gunakan nama dan foto contoh saat mencoba laporan.</li><li>Masuk sebagai admin untuk menugaskan laporan ke redaksi.</li><li>Beralih ke redaksi di tab yang sama, tulis berita lalu ajukan ke admin.</li><li>Kembali sebagai admin untuk meninjau, menjadwalkan, atau menerbitkan. Lihat hasilnya di portal pada browser ini.</li></ol><small>Statistik dan ruang iklan disimulasikan. Reset juga menghapus cadangan dan riwayat baca di browser ini.</small></details><div class="demoLinks">${user ? `<a href="/ruang">${icon("layout-dashboard")} Dashboard saya</a>` : ""}<a href="/admin">${icon("shield-check")} Masuk sebagai admin</a><a href="/redaksi">${icon("pen-line")} Masuk sebagai redaksi</a><a href="/">${icon("newspaper")} Buka portal</a><button id="reset">${icon("refresh-cw")} Reset demo</button></div>`,
  );
  const topics = [
    "Makassar",
    "BMKG",
    "Sulawesi",
    "Toraja",
    "Wisata",
    "Sepak Bola",
    "Pendidikan",
  ];
  const topicLinks = (ts) =>
    map(
      ts,
      (t) =>
        `<a href="/?q=${encodeURIComponent(t)}">#${esc(t.replaceAll(" ", ""))}</a>`,
    );
  const homePage =
    p === "/" &&
    !kanal &&
    !["simpan", "q", "indeks", "riwayat"].some((k) => q.has(k));
  function searchForm() {
    return `<form class="search" action="/">${icon("search")}<input name="q" type="search" aria-label="Kata kunci" value="${esc(search)}" placeholder="Cari berita, topik, atau lokasi…" maxlength="90" required><button class="btn">Cari</button></form>`;
  }
  function portal(body) {
    const today = date(now, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).replace(" WITA", "");
    return `<a class="skip" href="#main">Lewati navigasi</a><header class="wrap mast">${logo}<div class="tools"><span class="today">${today}</span>${demoMenu}<a class="btn red" aria-label="Lapor kejadian" href="/lapor">${icon("megaphone")}<span>Lapor kejadian</span></a><button class="square" data-theme aria-label="Ganti tema">${icon("moon")}</button></div></header>
<nav class="dock" aria-label="Navigasi utama"><div class="wrap nav">${toolsBtn("sections", "Semua kanal", "menu")}<div class="links"><a class="${homePage ? "active" : ""}" href="/">Terkini</a>${nav(6)}<a class="${q.has("indeks") && !kanal ? "active" : ""}" href="/?indeks=1">Indeks</a></div>${toolsBtn("findNews", "Cari berita", "search")}<a href="/?simpan=" data-saved aria-label="Berita tersimpan">${icon("bookmark")}</a></div></nav>
${sheet("sections", "Jelajahi kanal", `${logo}<div class="directory"><a href="/">Beranda</a>${nav()}<a href="/?indeks=1">Indeks berita</a><a href="/?simpan=" data-saved>Tersimpan</a><a href="/?riwayat=1">Riwayat baca</a></div><a class="btn red" href="/lapor">${icon("megaphone")} Lapor kejadian</a>`, "fromLeft")}
${sheet("findNews", "Cari berita", searchForm() + `<b>Topik populer</b><div class="chips">${topicLinks(topics)}</div>`, "finder")}
<main id="main" class="wrap main">${body}</main>${footerMarkup()}`;
  }
  const promo = () =>
    `<aside class="citizen"><div><b>${icon("megaphone")} Suara warga</b><h3>Ada cerita di sekitar Anda?</h3><p>Bagikan informasi dari lingkungan Anda untuk ditinjau tim redaksi.</p></div><a class="btn" href="/lapor">Kirim laporan ${icon("arrow-right")}</a></aside>`;
  function popular(story) {
    const list = published
      .filter((s) => s !== story)
      .sort(
        (a, b) =>
          (b.channel === story?.channel) - (a.channel === story?.channel) ||
          b.views - a.views,
      );
    return `<div class="rail">${list.length ? `<aside class="popular"><h2>${story ? "Berita terkait" : "Terpopuler"}</h2>${map(list.slice(0, 5), (s, i) => `<a href="${link(s)}"><strong>0${i + 1}</strong><div><h3>${esc(s.title)}</h3><small>${ch(s)}</small></div></a>`)}</aside>` : ""}${story || homePage || kanal || q.has("indeks") ? reader.slot("sidebar") : ""}${promo()}</div>`;
  }
  const saveBtn = (s, label = "") =>
    `<button class="save" data-save="${s.id}" aria-label="Simpan berita">${icon("bookmark")}${label ? `<span>${label}</span>` : ""}</button>`;
  const row = (s) =>
    `<article class="row"><a href="${link(s)}" aria-label="${esc(s.title)}">${img(s)}</a><div><b>${ch(s)}</b><h3><a href="${link(s)}">${esc(s.title)}</a></h3><p>${excerpt(s.body, 105)}</p><small>${date(s.time)}</small></div>${saveBtn(s)}</article>`;
  const pick = (s) =>
    `<a class="pick" href="${link(s)}">${img(s)}<div><b>${ch(s)}</b><h3>${esc(s.title)}</h3><small>${ago(s.time)}</small></div></a>`;
  const card = (s) =>
    `<a class="newsCard" href="${link(s)}">${img(s)}<b>${ch(s)}</b><h3>${esc(s.title)}</h3><small>${ago(s.time)}</small></a>`;
  function excerpt(text, n) {
    const str = text.trim().replace(/\s+/g, " ");
    return esc(
      str.length > n ? str.slice(0, n).replace(/\s+\S*$/, "") + "…" : str,
    );
  }
  function emptyState(saved) {
    return `<div class="empty">${icon(saved ? "bookmark" : "search")}<h3>${saved ? "Belum ada berita tersimpan" : "Berita tidak ditemukan"}</h3><p>${saved ? "Ketuk ikon penanda di samping berita untuk menyimpannya di perangkat ini." : "Coba kata kunci lain atau jelajahi semua kanal."}</p>${saved ? '<a class="btn" href="/?indeks=1">Jelajahi berita</a>' : '<button class="btn" data-panel="findNews">Cari lagi</button>'}</div>`;
  }
  function missing() {
    document.title = "Halaman tidak ditemukan | MediaIntelektual";
    return portal(
      `<section class="lost"><b>404 · Halaman tidak ditemukan</b><h1>Sepertinya kita keluar jalur.</h1><p>Berita mungkin sudah diarsipkan atau alamatnya berubah.</p><a class="btn" href="/">Kembali ke beranda ${icon("arrow-right")}</a><button class="btn light" data-panel="findNews">Cari berita</button></section>`,
    );
  }
  function home() {
    if (homePage) {
      document.title = "MediaIntelektual · Demo";
      return frontPage();
    }
    if (q.has("riwayat")) {
      const items = reader.recent();
      document.title = "Riwayat baca | MediaIntelektual";
      return portal(
        `<section class="recent"><h1>Riwayat baca</h1><p>Hingga 25 berita terakhir yang dibuka di browser ini.</p>${items.length ? '<button id="clearRead" class="light">Hapus riwayat</button>' + map(items, row) : '<a href="/?indeks=1">Belum ada riwayat. Jelajahi berita →</a>'}</section>`,
      );
    }
    const saved = q.has("simpan"),
      searching = q.has("q");
    if (kanal && !db.channels[kanal - 1]) return missing();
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
      : searching
        ? `Hasil pencarian “${esc(search)}”`
        : kanal
          ? esc(db.channels[kanal - 1])
          : "Indeks berita";
    const start =
      Math.max(
        0,
        Math.min(
          Math.ceil(list.length / 10) - 1,
          (parseInt(q.get("page")) || 1) - 1,
        ),
      ) * 10;
    function page(n) {
      const params = new URLSearchParams(q);
      params.set("page", n);
      return "/?" + esc(params);
    }
    document.title =
      (saved
        ? "Berita tersimpan"
        : searching
          ? "Pencarian"
          : db.channels[kanal - 1] || "Indeks berita") + " | MediaIntelektual";
    return portal(`<div class="columns results"><section><h1>${heading}</h1>${saved ? `<a href="/?riwayat=1">${icon("clock-3")} Riwayat baca</a>` : ""}<div class="flex filters"><span>${list.length} berita</span>${saved ? "" : `<form class="tools" action="/"><input type="hidden" name="${searching ? "q" : "indeks"}" value="${esc(search)}"><select name="kanal" aria-label="Filter kanal"><option value="">Semua kanal</option>${channels(kanal)}</select><button class="btn">Terapkan</button></form>`}</div>
${map(list.slice(start, start + 10), row) || emptyState(saved)}
<div class="flex pages">${start ? `<a href="${page(start / 10)}">← Sebelumnya</a>` : ""}${start + 10 < list.length ? `<a class="btn" href="${page(start / 10 + 2)}">Selanjutnya ${icon("arrow-right")}</a>` : ""}</div></section>${popular()}</div>`);
  }
  function frontPage() {
    if (!published.length) return portal(emptyState(false));
    // Allocate distinct stories to each section. Keep the newest publication first.
    const pool = [...published];
    function take(n, test = () => true) {
      const picked = [];
      for (let i = 0; i < pool.length && picked.length < n;) {
        if (test(pool[i])) picked.push(...pool.splice(i, 1));
        else i++;
      }
      return picked;
    }
    const lead = take(Math.min(3, Math.ceil(pool.length / 3))),
      spot = take(Math.min(3, Math.ceil(pool.length / 3)));
    const latest = take(4);
    const local = take(
      3,
      (s) => [1, 5].includes(s.channel) && s.title.includes("Makassar"),
    );
    const editors = take(3);
    const categories = [3, 6, 7]
      .map((id) => ({
        id,
        items: take(2, (s) => s.channel === id),
      }))
      .filter((group) => group.items.length);
    return portal(`<div class="columns hero ${spot.length ? "" : "solo"}"><section class="slides" aria-roledescription="karusel" aria-label="Berita utama">${map(lead, (s, i) => `<a class="slide" href="${link(s)}" ${i ? "hidden" : ""}>${reader.picture(s, !i)}<div class="heroText"><span class="badge">${ch(s)}</span><h1>${s.headline ? esc(s.headline) : excerpt(s.title, 86)}</h1><span class="meta">${icon("clock-3")} ${ago(s.time)} <i>·</i> ${author(s)}</span></div></a>`)}
<div class="dots">${map(lead, (_, i) => `<button data-slide="${i}" aria-label="Berita utama ${i + 1}" class="${i ? "" : "on"}"></button>`)}</div>
${lead.length > 1 ? `<div class="slideControls"><output aria-live="off">01 / 0${lead.length}</output><button data-prev aria-label="Berita sebelumnya">${icon("chevron-right")}</button><button data-pause aria-label="Jeda pergeseran">Ⅱ</button><button data-next aria-label="Berita selanjutnya">${icon("chevron-right")}</button></div><div class="slideClock"></div>` : ""}</section>
${spot.length ? `<aside class="picks"><h2>Sorotan Redaksi</h2>${map(spot, pick)}</aside>` : ""}</div>
<div class="topicLine"><div class="chips hotTopics"><b>${icon("trending-up")} Topik populer</b>${topicLinks(topics)}</div><button id="scrollTopics" hidden aria-label="Geser topik">${icon("chevron-right")}</button></div>${reader.slot("home-banner")}
<div class="columns feed"><section><h2>Berita Terkini</h2>${map(latest.length ? latest : published.slice(0, 1), row)}<a class="more" href="/?indeks=1">Lihat semua berita ${icon("arrow-right")}</a></section>${popular()}</div>
${editors.length ? `<section class="block"><h2>Pilihan Editor</h2><div class="triptych">${map(editors, card)}</div></section>` : ""}
${local.length ? `<section class="localNews block"><b>${icon("map-pin")} Kabar daerah</b><h2>Makassar &amp; Sulawesi Selatan</h2><div class="triptych">${map(local, (s, i) => `<a href="${link(s)}"><small>0${i + 1} &nbsp; / &nbsp; ${ch(s)}</small><h3>${esc(s.title)}</h3>${icon("arrow-right")}</a>`)}</div></section>` : ""}
<div class="triptych desks block">${map(categories, ({ id, items }) => `<section><h2><a href="/?kanal=${id}">${id === 3 ? "Ekonomi" : ch(items[0])} ${icon("arrow-right")}</a></h2>${card(items[0])}${items[1] ? `<h3><a href="${link(items[1])}">${esc(items[1].title)}</a></h3>` : ""}</section>`)}</div>`);
  }

  const input = (label, name, max = 60, value = "") =>
    `<label>${label}<input name="${name}" maxlength="${max}" required value="${esc(value)}"></label>`;
  const area = (label, min, max, rows, value = "") =>
    `<label>${label}<textarea name="body" minlength="${min}" maxlength="${max}" rows="${rows}" required>${esc(value)}</textarea></label>`;
  const form = (op, body, cls = "form", id = "") =>
    `<form method="post" data-op="${op}" data-id="${id}" class="${cls}">${body}</form>`;
  const button = (text, val = "", cls = "btn", confirm = "") =>
    `<button class="${cls}" value="${val}" ${confirm ? `data-ask="${confirm}"` : ""}>${text}</button>`;

  // Use the same lead in the editor preview and on the reader page.
  function articleParts(body, summary) {
    const paragraphs = body.trim().split(/\n\s*\n/);
    let intro = summary?.trim() || "";
    if (!intro && paragraphs.length > 1 && paragraphs[0].length <= 320)
      intro = paragraphs.shift();
    if (!intro) {
      const first = paragraphs[0].match(/^(.{20,230}?[.!?])\s+([\s\S]+)$/);
      if (first) {
        intro = first[1];
        paragraphs[0] = first[2];
      }
    }
    return { paragraphs, intro };
  }
  function article(s) {
    if (!s) return missing();
    reader.remember(s.id);
    s.views++;
    save();
    document.title = s.title + " | MediaIntelektual";
    const comments = db.comments.filter((c) => c.story === s.id && c.approved);
    const { paragraphs, intro } = articleParts(s.body, s.summary);
    const related = published
      .filter((x) => x !== s)
      .sort((a, b) => (b.channel === s.channel) - (a.channel === s.channel));
    const following = related[0] || s;
    const readMore = related.find((x) => x !== following);
    const tags = topics.filter(
      (t) =>
        t !== db.channels[s.channel - 1] &&
        (s.title + " " + s.body).toLowerCase().includes(t.toLowerCase()),
    );
    const minutes = Math.max(1, Math.ceil(s.body.split(/\s+/).length / 200));
    const canShare = reader.shareable(s);
    const share = `${s.title} ${location.origin}${link(s)}`;
    const writer = author(s);
    return portal(`<div class="readProgress"></div><div class="columns articleLayout"><article class="article">
<div class="crumb"><a href="/">Beranda</a> ${icon("chevron-right")} <a href="/?kanal=${s.channel}">${ch(s)}</a></div>${canShare ? "" : `<p class="localNote">${icon("lock")} Edisi lokal · Hanya di browser ini. Tautan publik tidak tersedia.</p>`}
<h1>${esc(s.title)}</h1><p class="intro">${esc(intro)}</p>
<div class="byline"><button data-panel="writer"><span class="avatar">${esc(find(db.users, s.author)?.name?.slice(0, 1))}</span><span>${writer}<small>${date(s.time)}</small></span></button><small>${icon("clock-3")} ${minutes} menit baca</small></div>
<div class="reader"><button data-panel="reading" aria-label="Pengaturan baca">Aa</button>${saveBtn(s, "Simpan")}${canShare ? `<button data-panel="share">${icon("share-2")} Bagikan</button><a class="wa" aria-label="Bagikan melalui WhatsApp" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2 22l1.4-5a10 10 0 1 1 3.7 3.7Zm2.4-2.4 3-1a8 8 0 1 0-2-2Z"/><path d="M8 7c-.7 0-1.3 1-1.3 2.1 0 3 4.8 8.1 8.3 7.7 1.4-.2 2.1-1.2 2-2.3l-2.8-1.4-1.1 1.2a8 8 0 0 1-3.6-3.4l1-1.2L9.3 7Z"/></svg></a>` : ""}</div>
${sheet("writer", writer, `<p>${find(db.users, s.author)?.role === "admin" ? "Administrator" : "Penulis"} · MediaIntelektual</p><p>${published.filter((x) => x.author === s.author).length} berita terbit · Liputan ${[...new Set(published.filter((x) => x.author === s.author).map(ch))].slice(0, 3).join(", ")}</p><h3>Berita terbaru penulis</h3><div class="demoLinks">${map(published.filter((x) => x.author === s.author).slice(0, 4), (x) => `<a href="${link(x)}">${esc(x.title)}</a>`)}</div>`)}
${sheet("reading", "Pengaturan baca", `<div class="typeControls"><button data-size="-1" aria-label="Perkecil teks">A−</button><output>20 px</output><button data-size="1" aria-label="Perbesar teks">A+</button></div><div class="demoLinks"><button data-font>Serif</button><button data-focus>${icon("focus")} <span>Fokus</span></button></div>`)}
${canShare ? sheet("share", "Bagikan berita", `<p>${esc(s.title)}</p><div class="demoLinks"><button hidden data-native="${esc(location.origin + link(s))}">${icon("share-2")} Bagikan lewat perangkat</button><a href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener noreferrer">WhatsApp ${icon("arrow-right")}</a><button data-copy="${esc(location.origin + link(s))}">${icon("link-2")} Salin tautan</button></div><small>Bagikan versi contoh dari portal demo.</small>`) : ""}
${reader.gallery(s)}
<div class="copy">${map(paragraphs, (t, i) => `<p>${esc(t)}</p>${!i && readMore ? `<a class="inlineRead" href="${link(readMore)}"><b>Baca juga</b> ${esc(readMore.title)}</a>` : ""}`)}</div>
${reader.slot("article")}<div class="chips tags"><a href="/?kanal=${s.channel}">#${ch(s)}</a>${topicLinks(tags)}</div>
${following !== s ? `<a class="nextRead" href="${link(following)}">${img(following)}<div><b>Berita selanjutnya</b><h3>${esc(following.title)}</h3></div>${icon("arrow-right")}</a>` : ""}
<div id="komentar"><h2>Komentar (${comments.length})</h2><small>Simulasi lokal · Gunakan nama dan komentar contoh.</small>${msg}${map(comments, (c) => `<p><strong>${esc(c.name)}</strong><br>${esc(c.body)}</p>`)}
${form("comment", input("Nama", "name") + area("Tanggapan", 3, 1000, 3) + button(icon("send") + " Kirim komentar"), "form", s.id)}</div></article>${popular(s)}</div>`);
  }

  function report() {
    document.title = "Lapor kejadian | MediaIntelektual";
    return portal(
      `<section class="narrow"><a href="/">← Beranda</a><h1>Lapor kejadian</h1><p>Laporan akan masuk ke antrean pemeriksaan admin di browser ini. Gunakan data dan foto contoh saja.</p>${msg}${form("report", input("Nama pelapor", "name") + input("Judul laporan", "title", 150) + input("Lokasi kejadian", "location", 120) + area("Detail kejadian", 15, 4000, 6) + file + button(icon("send") + " Kirim laporan"))}</section>`,
    );
  }
  function login(role) {
    document.title = "Masuk · " + role + " | MediaIntelektual";
    const team = db.users.filter((u) => u.role === role && u.active);
    return `<div class="login"><div class="entryBar">${deskTools.theme}${demoMenu}</div><section class="scene"><div><b>MediaIntelektual</b><h1>Ruang kerja redaksi</h1><p>Kelola berita, tinjau laporan warga, dan atur jadwal penerbitan.</p></div></section><div class="entry">${logo}<h1>Masuk sebagai ${role}</h1><p>Simulasi ruang kerja · Gunakan data contoh saja.</p>${team.length ? form("login", `<label>Akun demo<select name="id">${map(team, (u) => `<option value="${u.id}">${esc(u.name)}</option>`)}</select></label>${button("Masuk " + icon("arrow-right"))}`) : "<p>Belum ada akun aktif.</p>"}<p><a href="/">← Kembali ke portal</a></p></div></div>`;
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

  const stateInfo = {
    Terbit: ["circle-check", "green"],
    Tinjauan: ["clock-3", "amber"],
    Revisi: ["pencil", "orange"],
    Draf: ["file-text", "grey"],
    Terjadwal: ["calendar-days", "blue"],
    Arsip: ["archive", "red"],
  };
  const badgeState = (label, color = stateInfo[label]?.[1] || "blue") =>
    `<span class="state ${color}">${esc(label)}</span>`;
  function trend() {
    const total = own.reduce((n, s) => n + s.views, 0);
    const days = [
      "6 hari lalu",
      "5 hari lalu",
      "4 hari lalu",
      "3 hari lalu",
      "Dua hari lalu",
      "Kemarin",
      "Hari ini",
    ];
    const values = [0.08, 0.105, 0.135, 0.118, 0.17, 0.153].map((r) =>
      Math.floor(total * r),
    );
    values.push(total - values.reduce((a, b) => a + b, 0));
    const peak = Math.max(...values, 1);
    const pts = values.map((n, i) => [12 + i * 62, 108 - (92 * n) / peak]);
    const line = "M" + pts.map((pt) => pt.join(" ")).join(" L");
    return `<section class="panel traffic"><div class="flex"><h3>Tayangan berita</h3><small>7 hari · Simulasi</small></div><strong>${total.toLocaleString("id-ID")}</strong><svg viewBox="0 0 396 125" role="img" aria-label="Simulasi tayangan selama tujuh hari"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#2976f2" stop-opacity=".32"/><stop offset="1" stop-color="#2976f2" stop-opacity="0"/></linearGradient></defs>${map([18, 50, 82, 114], (y) => `<path d="M0 ${y}h396" stroke="var(--rule)" stroke-dasharray="4 4"/>`)}<path d="${line} V120 H12Z" fill="url(#wash)"/><path d="${line}" fill="none" stroke="#286ae2" style="stroke-width:3.3" stroke-linejoin="round"/>${map(pts, ([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" stroke="var(--bg)" fill="#286ae2"><title>${days[i]} · ${values[i]}</title></circle>`)}</svg>
<div class="week">${map(values, (v, i) => `<span>${new Date(now - (6 - i) * 864e5).toLocaleDateString("id-ID", { weekday: "short", timeZone: "Asia/Makassar" })}<strong>${v.toLocaleString("id-ID")}</strong></span>`)}</div><small>Distribusi harian disimulasikan dari total tayangan.</small></section>`;
  }
  function summary() {
    const draft = own.find((s) => s.status === "Draf");
    const tasks = admin
      ? [
          ["tinjauan", count("Tinjauan"), "Naskah untuk ditinjau", "file-text"],
          [
            "laporan",
            reports.filter((r) => r.status === "Baru").length,
            "Laporan warga baru",
            "megaphone",
          ],
          [
            "komentar",
            db.comments.filter((c) => !c.approved).length,
            "Komentar tertunda",
            "message-square",
          ],
        ]
      : [
          [
            "berita?status=Revisi",
            count("Revisi"),
            "Naskah perlu revisi",
            "pencil",
          ],
          [
            "laporan",
            reports.filter((r) => r.status === "Ditugaskan").length,
            "Penugasan saya",
            "megaphone",
          ],
          [
            draft ? "tulis/?id=" + draft.id : "tulis",
            count("Draf"),
            draft ? "Lanjutkan draf terakhir" : "Mulai naskah baru",
            "pen-line",
          ],
        ];
    const top = own
      .filter((s) => s.status === "Terbit")
      .sort((a, b) => b.views - a.views)
      .slice(0, 4);
    return `<div class="workQueue">${map(tasks, ([to, n, t, i]) => `<a href="/ruang/${to}">${icon(i)}<span>${t}</span><strong>${n}</strong>${icon("chevron-right")}</a>`)}</div>
<div class="stats">${map(statuses, (k) => `<a href="/ruang/berita?status=${k}"><span class="state ${stateInfo[k][1]}">${icon(stateInfo[k][0])}</span><strong>${count(k)}</strong>${k}</a>`)}</div>
<div class="insights">${trend()}<section class="panel topStories"><h3>Berita paling dibaca</h3>${map(top, (s) => `<a href="${link(s)}">${img(s)}<span>${esc(s.title)}</span><small>${icon("eye")} ${s.views.toLocaleString("id-ID")}</small></a>`) || "<p>Belum ada berita terbit.</p>"}</section></div>
<div class="flex"><h2>${admin ? "Berita terbaru" : "Naskah saya"}</h2><a href="/ruang/berita">Lihat semua →</a></div>`;
  }

  const deskTools = createDesk({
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
  });
  function section(page) {
    switch (page) {
      case "kalender":
        return deskTools.calendar();
      case "laporan":
        return (
          map(
            reports,
            (
              r,
            ) => `<section class="panel"><b>LP-${r.id}</b> ${badgeState(r.status)}<h3>${esc(r.title)}</h3><small>${esc(r.name)} · ${esc(r.location)} · ${date(r.time)}</small><p>${esc(r.body)}</p>${r.image ? img(r) : ""}
${
  admin
    ? form(
        "assign",
        `<label>Status<select name="status">${options(["Diperiksa", "Ditugaskan", "Selesai", "Ditolak"], r.status)}</select></label><label>Penulis<select name="assignee"><option value="">Pilih penulis</option>${map(
          db.users.filter((u) => u.role === "redaksi" && u.active),
          (u) =>
            `<option value="${u.id}" ${r.assignee === u.id ? "selected" : ""}>${esc(u.name)}</option>`,
        )}</select></label>${button("Perbarui")}`,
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
              `<section class="panel">${badgeState(c.approved ? "Tampil" : "Menunggu tinjauan", c.approved ? "green" : "amber")} <small>${c.time ? date(c.time) : "Komentar contoh"}</small><h3><a href="${find(published, c.story) ? "/berita/?id=" + c.story : "/ruang/tulis/?id=" + c.story}">${esc(find(db.stories, c.story)?.title)} ↗</a></h3><p>${esc(c.name)} — ${esc(c.body)}</p>${form("moderate", button(c.approved ? "Sembunyikan" : "Setujui", "toggle") + button("Hapus", "delete", "btn red", "Hapus komentar ini?"), "actions", c.id)}</section>`,
          ) || "<p>Belum ada komentar.</p>"
        );
      case "kanal":
        return `<div class="panel"><h3>Kanal aktif</h3><div class="drawer">${map(db.channels, (name, i) => `<a href="/?kanal=${i + 1}">${esc(name)} · ${published.filter((s) => s.channel === i + 1).length} terbit</a>`)}</div>${form("channel", '<input aria-label="Nama kanal baru" name="name" required maxlength="28" placeholder="Nama kanal baru">' + button("Tambah kanal"), "actions")}</div>`;
      case "tim":
        return (
          map(
            db.users,
            (u) =>
              `<div class="panel flex"><div><strong>${esc(u.name)}</strong> · ${u.role} ${badgeState(u.active ? "Aktif" : "Nonaktif", u.active ? "green" : "grey")}</div>${u.role === "redaksi" ? form("toggle", button(u.active ? "Nonaktifkan" : "Aktifkan", "", "btn light", `Ubah akses akun ${esc(u.name)}?`), "", u.id) : ""}</div>`,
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
          `<div class="tagPreview">${logo}</div>` +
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
              ? `<form class="actions"><input aria-label="Cari judul berita" name="q" placeholder="Cari judul berita" value="${esc(search)}"><select aria-label="Filter status" name="status"><option value="">Semua status</option>${options(statuses, filter)}</select>${button("Filter")}</form>`
              : "") +
          (map(
            list,
            (s) =>
              `<section class="panel"><div class="storyLine">${img(s)}<div><b>${ch(s)}</b> ${badgeState(s.status)}<h3><a href="/ruang/tulis/?id=${s.id}">${esc(s.title)}</a></h3><small>${author(s)} · Diperbarui ${ago(s.updated)}${s.status === "Terjadwal" ? " · Terbit " + date(s.time) : ""}</small></div><a class="btn light" href="/ruang/tulis/?id=${s.id}">${admin && s.status === "Tinjauan" ? "Tinjau" : "Buka"} →</a></div>${s.note ? `<p>Catatan admin — ${esc(s.note)}</p>` : ""}</section>`,
          ) || '<div class="empty">Belum ada berita yang sesuai.</div>')
        );
      }
    }
  }
  function desk(page) {
    const menu = [
      ["ringkasan", "layout-dashboard", "Dashboard"],
      ["berita", "newspaper", "Berita"],
      ["kalender", "calendar-days", "Kalender editorial"],
      ["laporan", "megaphone", "Laporan warga"],
      ["tinjauan", "file-text", "Tinjauan"],
      ["komentar", "message-square", "Komentar"],
      ["kanal", "tags", "Kanal"],
      ["tim", "users", "Tim redaksi"],
      ["pengaturan", "settings", "Pengaturan"],
    ].slice(0, admin ? 9 : 4);

    const title = menu.find((m) => m[0] === page)?.[2];
    document.title = (title || "Akses terbatas") + " · Ruang redaksi";
    const side = `<div class="side">${logo}<nav>${map(menu, ([k, i, t]) => `<a href="/ruang/${k}" ${page === k ? 'class="on" aria-current="page"' : ""}>${icon(i)} ${t}</a>`)}</nav><a href="/">${icon("arrow-left")} Buka portal</a>${form("logout", button(icon("log-out") + " Keluar", "", ""), "")}</div>`;
    return `<div class="workspace"><aside class="sideHost">${side}</aside>
${sheet("deskMenu", "Menu redaksi", side, "fromLeft")}
<main class="board"><div class="boardTools">${toolsBtn("deskMenu", "Menu redaksi", "menu", "openSide")}<b>${admin ? "Administrator" : "Redaksi"}</b><span class="identity"><i class="avatar">${esc(user.name[0])}</i>${esc(user.name)}</span>${deskTools.notifications()}${deskTools.theme}${demoMenu}</div>
<div class="flex pageTitle"><h1>${title || (!admin ? "Akses terbatas" : "Halaman tidak tersedia")}${page === "ringkasan" ? " " + user.role : ""}</h1><a class="btn" href="/ruang/tulis">${icon("pen-line")} Tulis berita</a></div>${msg}${title ? section(page) : `<p class="notice">${!admin ? "Halaman ini tidak tersedia untuk akun redaksi. Hubungi admin jika perlu akses." : "Halaman ini tidak tersedia."} <a href="/ruang">Kembali ke dashboard</a></p>`}</main></div>`;
  }
  function edit(id) {
    document.title = "Editor berita | MediaIntelektual";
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
            "Terbitkan di portal demo? Berita hanya tersedia di browser ini.",
          )
        : button("Ajukan ke admin", "Tinjauan"));

    const content =
      input("Judul berita", "title", 190, s?.title || r?.title) +
      `<label>Judul singkat untuk beranda (opsional)<input name="headline" maxlength="76" value="${esc(s?.headline)}" placeholder="Gunakan judul berita"><small id="shortInfo"></small></label><label>Kanal<select name="channel" required>${channels(s?.channel)}</select></label>
<label>Ringkasan (opsional)<textarea name="summary" rows="2" maxlength="320" placeholder="Jika kosong, gunakan paragraf pertama.">${esc(s?.summary)}</textarea></label>` +
      area("Isi berita", 30, 40000, 10, s?.body);
    const photos = `${s ? `<button type="button" class="zoom" data-panel="fullPhoto">${img(s)} Perbesar foto ${icon("eye")}</button>` : ""}${editable ? deskTools.media(s, r) + file : ""}
<fieldset class="credits" ${editable ? "" : "disabled"}><label>Keterangan foto<input name="caption" maxlength="160" value="${esc(s?.caption)}" placeholder="Foto ilustrasi"></label><label>Kredit foto<input name="credit" maxlength="90" value="${esc(s?.credit)}" placeholder="Nama fotografer atau sumber"></label></fieldset>`;
    const timing =
      admin && editable
        ? `<label>Waktu terbit (WITA)<input type="datetime-local" name="when" value="${when}"><small>Isi hanya untuk menjadwalkan publikasi.</small></label>`
        : "";
    return `<div class="paper"><section class="narrow"><div class="flex"><a href="/ruang/berita">← Daftar berita</a><a href="/ruang">Dashboard</a>${deskTools.theme}${demoMenu}</div>
<div class="flex"><h1>${s ? "Naskah" : "Tulis"} berita</h1>${s ? badgeState(s.status) : ""}</div>${msg}${editable ? `<div class="saveInfo"><span id="draftStatus" role="status">Cadangan otomatis di browser ini</span><button type="button" id="discardBackup" hidden>Buang cadangan</button></div>` : ""}${deskTools.versions(s, editable)}
${r ? `<p class="notice">LP-${r.id} · ${esc(r.location)} — ${esc(r.body)} Verifikasi informasi sebelum menerbitkan.</p>` : ""}
${s?.note ? `<p>Catatan admin — ${esc(s.note)}</p>` : ""}
${s?.status === "Terbit" ? `<a href="${link(s)}">Lihat di portal ↗</a>` : ""}
${form("save", `<fieldset ${editable ? "" : "disabled"}>${content}</fieldset>${photos}${timing}<div class="actions composeActions"><button type="button" class="light" id="see">${icon("eye")} Pratinjau</button>${editable ? actions : ""}</div>`, "form", s?.id)}
${s ? sheet("fullPhoto", "Foto berita", img(s)) : ""}
${sheet("proof", "Pratinjau berita", '<div class="proofButtons"><button data-format="article" aria-pressed="true">Artikel</button><button data-format="wide" aria-pressed="false">Beranda</button><button data-format="phone" aria-pressed="false">Ponsel</button></div><article class="article"></article><div class="previewLead" hidden></div>', "proof")}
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
    return missing();
  }

  const askDialog = sheet(
    "ask",
    "Konfirmasi",
    `<p></p><div class="actions"><button data-close>Batal</button><button class="btn red" id="yes">Lanjutkan</button></div>`,
  );
  document.body.innerHTML =
    route() +
    demoDialog +
    askDialog +
    `<div role="status" id="toast"></div><button id="up" aria-label="Kembali ke atas" hidden>↑</button>`;
  reader.setup();
  deskTools.setup();
  function ask(message, ok) {
    const dialog = $("#ask");
    dialog.querySelector("p").textContent = message;
    $("#yes").onclick = () => {
      dialog.close();
      ok();
    };
    dialog.showModal();
  }
  $("#reset").onclick = () =>
    ask(
      "Kembalikan semua data contoh? Perubahan di browser ini akan dihapus.",
      () => {
        deskTools.finish();
        for (const k of [
          key,
          "mi.saved",
          "mi.mode",
          "mi.serif",
          "mi.textSize",
          "mi.recent",
          ...Object.keys(localStorage).filter((k) => k.startsWith("mi.draft.")),
        ])
          localStorage.removeItem(k);
        delete sessionStorage.miRole;
        location.assign("/");
      },
    );
  document.addEventListener(
    "submit",
    (e) => {
      const button = e.submitter;
      if (!button?.dataset.ask || button.dataset.accept) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      ask(button.dataset.ask, () => {
        button.dataset.accept = "true";
        e.target.requestSubmit(button);
        delete button.dataset.accept;
      });
    },
    true,
  );
  const allNodes = (s) => [...document.querySelectorAll(s)];
  for (const trigger of allNodes("[data-panel]"))
    trigger.onclick = () => {
      const box = document.getElementById(trigger.dataset.panel);
      box.showModal();
      box.querySelector("input[type=search]")?.focus();
    };
  for (const close of allNodes("[data-close]"))
    close.onclick = () => close.closest("dialog").close();
  for (const dialog of allNodes(".sheet"))
    dialog.onclick = (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    };
  let timer;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("visible");
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove("visible"), 2600);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-save]");
    if (b) {
      const active = b.classList.contains("bookmarked");
      toast(
        active
          ? "Berita disimpan di perangkat ini"
          : "Berita dihapus dari simpanan",
      );
      if (b.querySelector("span"))
        b.querySelector("span").textContent = active ? "Tersimpan" : "Simpan";
    }
    if (e.target.closest("[data-focus]")) $("#reading").close();
    if (e.target.closest("[data-size]"))
      $("#reading output").textContent = $(".copy").style.fontSize;
    if (e.target.closest("[data-theme]")) updateTheme();
  });
  function updateTheme() {
    const btn = $("[data-theme]");
    if (btn)
      btn.innerHTML = icon(
        document.documentElement.classList.contains("dark") ? "sun" : "moon",
      );
  }
  window.addEventListener("DOMContentLoaded", () => {
    updateTheme();
    const save = $(".reader .bookmarked span");
    if (save) save.textContent = "Tersimpan";
  });
  if ($("[data-copy]"))
    $("[data-copy]").onclick = async () => {
      try {
        await navigator.clipboard.writeText($("[data-copy]").dataset.copy);
        $("#share").close();
        toast("Tautan disalin");
      } catch {
        const field = document.createElement("input");
        field.value = $("[data-copy]").dataset.copy;
        field.readOnly = true;
        $("#share").append(field);
        field.select();
      }
    };
  const progress = $(".readProgress"),
    storyCopy = $(".article .copy");
  function reading() {
    $("#up").hidden =
      scrollY < 650 ||
      !$(".site-footer") ||
      $(".site-footer").getBoundingClientRect().top < innerHeight;
    if (progress) {
      const y = storyCopy.getBoundingClientRect();
      $(".reader").classList.toggle(
        "floating",
        y.top < innerHeight * 0.65 && y.bottom > 95,
      );
    }
    if (progress)
      progress.style.transform = `scaleX(${Math.min(1, scrollY / Math.max(1, storyCopy.getBoundingClientRect().bottom + scrollY - innerHeight * 0.74))})`;
  }
  $("#up").onclick = () =>
    window.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
    });
  window.addEventListener("scroll", reading, { passive: true });
  window.addEventListener("resize", reading);
  reading();
  for (const image of allNodes("main img:not([hidden])")) {
    if (image.complete) continue;
    image.classList.add("pending");
    image.onload = image.onerror = () => image.classList.remove("pending");
  }
  if ($("[name=tag]"))
    $("[name=tag]").oninput = (e) =>
      ($(".tagPreview small").textContent = e.target.value);
  function proofMode(mode) {
    $("#proof article").hidden = mode !== "article";
    $(".previewLead").hidden = mode === "article";
    $(".previewLead").classList.toggle("phone", mode === "phone");
    allNodes("[data-format]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.format === mode)),
    );
    $("#proof").scrollTop = 0;
  }
  for (const b of allNodes("[data-format]"))
    b.onclick = () => proofMode(b.dataset.format);
  if ($("#see"))
    $("#see").onclick = async () => {
      const form = $("[data-op=save]");
      const field = (k) => form.elements.namedItem(k)?.value;
      const s = find(own, form.dataset.id);
      let image;
      try {
        image =
          (await photo(form.elements.foto?.files[0])) || deskTools.cover(form);
      } catch {
        toast("Gambar tidak dapat dibaca. Silakan pilih foto lain.");
        return;
      }
      const { paragraphs, intro } = articleParts(
        field("body"),
        field("summary"),
      );
      const visual = { image, x: field("x") || s?.x, y: field("y") || s?.y };
      const heading =
        field("headline").trim() || field("title") || "Tanpa judul";
      $(".previewLead").innerHTML =
        `${reader.picture(visual, true)}<div><span class="badge">${esc(db.channels[field("channel") - 1])}</span><h1>${excerpt(heading, 86)}</h1><small>Baru saja · ${s ? author(s) : esc(user.name)}</small></div>`;
      proofMode("article");
      $("#proof article").innerHTML =
        `<b>${esc(db.channels[field("channel") - 1])}</b><h1>${esc(field("title") || "Tanpa judul")}</h1><p class="intro">${esc(intro)}</p><small>${s ? author(s) : esc(user.name)}</small><img class="cover" style="${reader.position(visual)}" src="${esc(image)}" alt=""><small>${esc(field("caption") || "Foto ilustrasi")} · ${esc(field("credit") || (image.startsWith("data:") ? "Unggahan redaksi" : "Unsplash"))}</small><div class="copy">${map(paragraphs, (t) => `<p>${esc(t)}</p>`)}</div>`;
      const gallery =
        s && !form.elements.cover
          ? s.gallery || []
          : new FormData(form).getAll("gallery");
      if (gallery.length)
        $("#proof article").insertAdjacentHTML(
          "beforeend",
          `<div class="photoStrip">${map(gallery, (k) => `<img src="/assets/${esc(k)}.jpg" alt="${esc(seed.photos[k])}">`)}</div>`,
        );
      $("#proof").showModal();
      $("#proof").scrollTop = 0;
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
      deskTools.setImage("");
      preview.hidden = true;
      $("#fileName").textContent = "Belum ada foto";
      try {
        const fileChosen = e.target.files[0];
        const data = await photo(fileChosen);
        if (e.target.files[0] !== fileChosen) return;
        if (data) {
          $("#fileName").textContent = e.target.files[0].name;
          preview.src = data;
          preview.hidden = false;
          deskTools.setImage(data);
        }
      } catch (err) {
        e.target.value = "";
        toast(err.message);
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
            time,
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
            : {
                id: Math.max(113, db.nextStory || 0, next(db.stories)),
                author: user.id,
                views: 0,
              };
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
          if (id) deskTools.snapshot(s);
          else db.nextStory = s.id + 1;
          Object.assign(s, {
            local: true,
            editor: user.id,
            headline: d.headline.trim(),
            x: Number(d.x),
            y: Number(d.y),
            gallery: new FormData(f)
              .getAll("gallery")
              .filter((k) => Object.hasOwn(seed.photos, k))
              .slice(0, 4),
            title: d.title,
            body: d.body,
            summary: d.summary.trim(),
            caption: d.caption.trim(),
            credit: d.credit.trim(),
            channel: Number(d.channel),
            image: image || deskTools.cover(f),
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
          notice =
            "Berita disimpan dengan status " +
            s.status +
            ". Hanya di browser ini.";
          target = "/ruang/berita";
          break;
        }
        case "status":
          if (action === "Hapus") {
            db.stories = db.stories.filter((s) => s.id !== id);
            db.comments = db.comments.filter((c) => c.story !== id);
          } else {
            deskTools.snapshot(find(db.stories, id));
            Object.assign(find(db.stories, id), {
              status: action,
              editor: user.id,
              local: true,
              updated: time,
              time: null,
              note: d.note || "",
            });
          }
          target = "/ruang/berita";
          break;
      }
      save();
      if (op === "save" || op === "status") deskTools.finish();
      sessionStorage.miNotice = notice;
      if (op === "comment") {
        history.replaceState(null, "", target);
        location.reload();
        return;
      }
      location.assign(target);
    } catch (err) {
      db = JSON.parse(localStorage.getItem(key)) || initial();
      toast(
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
