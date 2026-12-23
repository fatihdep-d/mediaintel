function createOperations({
  $,
  db,
  cfg,
  user,
  admin,
  esc,
  icon,
  map,
  link,
  find,
  form,
  button,
  input,
  logo,
  file,
  date,
  q,
  toast,
  published,
}) {
  const field = (
    label,
    name,
    value = "",
    max = 160,
    type = "text",
    attrs = "",
  ) =>
    `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" maxlength="${max}" ${attrs}></label>`;
  const password = (label, required = true) =>
    field(
      label,
      "password",
      "",
      72,
      "password",
      'autocomplete="new-password" minlength="12" ' +
        (required ? "required" : ""),
    );
  const code = field(
    "Kode autentikasi jika aktif",
    "code",
    "",
    6,
    "text",
    'autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}"',
  );
  function login(role) {
    return form(
      "login",
      `<input type="hidden" name="role" value="${role}">` +
        field(
          "Nama pengguna",
          "login",
          "",
          48,
          "text",
          'autocomplete="username" required',
        ) +
        field(
          "Kata sandi",
          "password",
          "",
          72,
          "password",
          'autocomplete="current-password" required',
        ) +
        code +
        button("Masuk"),
    );
  }
  const checked = (name, txt, v) =>
    `<label class="optIn"><input type="checkbox" name="${name}" ${v ? "checked" : ""}> ${txt}</label>`;
  const option = (id, label, current) =>
    `<option value="${esc(id)}" ${String(id) === String(current) ? "selected" : ""}>${esc(label)}</option>`;
  const avatar = (u) =>
    u?.avatar ? `<img src="${esc(u.avatar)}" alt="">` : esc(u?.name?.[0]);
  function panel(name) {
    const wrap = (op, html) => form(op, html, "panel form liveForm");
    switch (name) {
      case "pengaturan":
        return wrap(
          "settings",
          `<div class="tagPreview">${logo}</div><p class="liveNote">${cfg.online ? "Portal terbuka untuk umum." : "Portal tertutup. Hanya anggota tim yang sudah masuk dan menyelesaikan verifikasi yang dapat melihat isi portal."} <a href="/ruang/iklan">Atur iklan dan layanan Google</a></p>${input("Teks di bawah logo", "tag", 45, cfg.tag)}
${map(["logo", "favicon"], (k) => `<label>Ganti ${k} (opsional)<input type="file" accept="image/png,image/webp,image/jpeg" name="${k}"></label>`)}
<h3>Kontak dan media sosial</h3><small>Gunakan tautan HTTPS akun resmi. Kosongkan yang belum tersedia agar ikonnya tidak ditampilkan.</small>${field("Email redaksi", "contact", cfg.contact, 128, "email")}${field("Email kerja sama", "partner", cfg.partner, 128, "email")}
${map(["Instagram", "Facebook", "X", "YouTube", "TikTok"], (k) => field(k, k, cfg.social[k], 240, "url", 'placeholder="https://"'))}
<h3>Identitas perusahaan</h3>${field("Nama perusahaan", "company", cfg.company, 120)}${field("Penanggung jawab", "publisherName", cfg.publisherName, 100)}${field("Alamat kantor", "address", cfg.address, 240)}${field("Telepon kantor", "telephone", cfg.telephone, 45, "tel")}<label>Profil perusahaan<textarea rows="4" maxlength="800" name="about">${esc(cfg.about)}</textarea></label><h3>Penerbitan</h3>
${checked("online", "Buka portal untuk publik", cfg.online)}
<small>Mode publik membuka berita, laporan, komentar dan pengindeksan. Lengkapi email redaksi dan terbitkan minimal satu berita asli sebelum membuka portal. Periksa domain dan HTTPS terlebih dahulu.</small>
${button("Simpan perubahan", "", "btn", "Simpan pengaturan dan status publik portal?")}`,
        );
      case "iklan":
        return wrap(
          "ads",
          `<h3>Google AdSense</h3><p class="liveNote">${cfg.publisher ? "ID penayang tersimpan · " + Object.values(cfg.ads).filter(Boolean).length + " unit diaktifkan" : "Belum dikonfigurasi · Iklan nonaktif"}</p><small>Isi ID penayang dari akun Google AdSense, lalu pilih posisi dan centang unit yang akan digunakan. Periksa <a href="/ads.txt" target="_blank" rel="noopener">ads.txt</a> setelah portal dibuka.</small><p>Unit tanpa ID atau tanpa persetujuan pembaca disembunyikan. Tayangan memerlukan persetujuan Google.</p>
${field("ID penayang", "publisher", cfg.publisher, 32, "text", 'placeholder="ca-pub-…"')}
${map(
  [
    ["home-banner", "Beranda"],
    ["sidebar", "Kolom samping"],
    ["article", "Artikel"],
  ],
  ([key, title]) =>
    `<div class="panel">${checked("on-" + key, title, cfg.ads[key])}<label>Posisi<select name="pos-${key}">${map(["before", "after"], (v, i) => option(v, ["Sebelum ", "Sesudah "][i] + { "home-banner": "topik populer", article: "isi berita", sidebar: "rekomendasi berita" }[key], cfg.positions?.[key] || "after"))}</select></label>${field("ID unit iklan", key, cfg.units?.[key] || cfg.ads[key], 16, "text", 'inputmode="numeric"')}</div>`,
)}
<h3>Google Analytics 4</h3><small>Masukkan ID pengukuran G-… dari aliran data situs. Kosongkan untuk menonaktifkan.</small>${field("ID pengukuran", "ga", cfg.ga, 32, "text", 'placeholder="G-…"')}<h3>Google Search Console</h3>${field("Token verifikasi situs", "verification", cfg.verification, 160, "text", 'autocomplete="off"')}<small>Untuk properti awalan URL, salin nilai content dari tag HTML Google. Tag muncul di beranda setelah mode publik aktif. Verifikasi kepemilikan di Search Console dan kirim <a href="/sitemap.xml" target="_blank" rel="noopener">sitemap.xml</a>. Properti domain memakai DNS.</small>${button("Simpan konfigurasi", "", "btn", "Simpan pengaturan layanan Google?")}`,
        );
      case "akun": {
        const first = db.mustSecure;
        const devices = db.devices || [];
        const revoke = (key, label) =>
          form(
            "revoke",
            '<input type="hidden" name="device" value="' +
              key +
              '">' +
              button(
                label,
                "",
                "btn light",
                "Keluarkan perangkat ini dari akun?",
              ),
            "actions",
          );
        return (
          wrap(
            "account",
            `<h3>${esc(user.login)} · Keamanan akun</h3>
          ${first ? "<p>Gunakan kata sandi baru dan verifikasi dua langkah untuk membuka ruang redaksi. Sesi persiapan berlaku 15 menit.</p>" : ""}
          ${input("Nama tampilan", "name", 60, user.name)}${field("Bio penulis", "bio", user.bio, 250)}
          ${first || user.rights?.upload === false ? "" : file.replace("Foto pendukung", "Foto profil")}
          ${field("Kata sandi saat ini", "current", "", 72, "password", 'required autocomplete="current-password"')}
          ${password(first ? "Kata sandi baru · minimal 12 karakter" : "Ganti kata sandi (opsional)", first)}
          ${db.setup ? '<p>Tambahkan akun berbasis waktu di aplikasi autentikator. Masukkan kunci ini secara manual, lalu ketik enam angka dari aplikasi.</p><code class="secretKey">' + esc(db.setup) + "</code>" : "<p>Masukkan kode baru dari autentikator. Jika baru masuk, tunggu kode berikutnya.</p>"}
          ${code.replace("jika aktif", "").replace('name="code"', 'name="code" required')}
          <small>Menyimpan akun akan mengeluarkan perangkat lain.</small>
          <div class="actions">${first ? button("Ganti sandi dan aktifkan verifikasi", "enable") : button("Simpan akun", "update") + button("Buat kode pemulihan baru", "recovery", "btn light", "Ganti kode pemulihan sebelumnya?")}</div>
          ${!first && !db.canRecover ? "<p>Anda belum memiliki kode pemulihan. Buat satu dan simpan secara pribadi.</p>" : ""}`,
          ) +
          (!devices.length
            ? ""
            : `<section class="panel"><h2>Perangkat masuk (${devices.length})</h2>
          ${map(devices, (d) => `<div class="deviceLine"><div><strong>${esc(d.device)}</strong><br><small>Masuk ${date(d.created)} · Berakhir ${date(d.expires)}</small></div>${d.current ? "<b>Perangkat ini</b>" : revoke(d.id, "Keluarkan")}</div>`)}
          ${devices.length > 1 ? revoke("others", "Keluarkan semua perangkat lain") : ""}</section>`)
        );
      }
    }
  }
  function filters() {
    return `<select name="channel" aria-label="Kanal">${option("", "Semua kanal")}${map(db.channels, (c, i) => option(i + 1, c, q.get("channel")))}</select>
<select name="author" aria-label="Penulis">${option("", "Semua penulis")}${map(
      db.users.filter((u) => admin || u.id === user.id),
      (u) => option(u.id, u.name, q.get("author")),
    )}</select>
${field("Diperbarui", "day", q.get("day"), 10, "date")}`;
  }
  const matches = (s) =>
    (!q.get("channel") || s.channel === +q.get("channel")) &&
    (!q.get("author") || s.author === +q.get("author")) &&
    (!q.get("day") ||
      new Date(s.updated + 28800000).toISOString().slice(0, 10) ===
        q.get("day"));
  const reportFilters = () =>
    `<form class="actions reportFilters"><input aria-label="Cari laporan" name="q" placeholder="Nama, judul, lokasi, nomor" value="${esc(q.get("q"))}"><select name="status" aria-label="Status laporan">${option("", "Semua status")}${map(["Baru", "Diperiksa", "Ditugaskan", "Selesai", "Ditolak"], (v) => option(v, v, q.get("status")))}</select>${button("Terapkan")}</form>`;
  function period() {
    const href = (val) => {
      const url = new URLSearchParams(q);
      url.set("periode", val);
      return "?" + esc(url) + "#peringkat";
    };
    return `<nav class="period" id="peringkat">${map(
      [
        ["day", "Hari ini"],
        ["week", "7 hari"],
      ],
      ([v, t]) =>
        `<a href="${href(v)}" aria-current="${(q.get("periode") || "day") === v}">${t}</a>`,
    )}</nav>`;
  }
  function breaking() {
    const s = find(published, cfg.breaking);
    return s
      ? `<a class="flash" href="${link(s)}"><b>${esc(cfg.flash?.label || "Berita mendesak")}</b>${esc(s.title)}</a>`
      : "";
  }
  function byline(s) {
    const ed = find(db.users, s.editor);
    return `<small class="creditLine">${ed && ed.id ? "Editor · " + esc(ed.name) : ""}${s.updated > s.time ? " · Diperbarui " + date(s.updated) : ""}</small>`;
  }
  const details = (s) =>
    `<div class="storyEnd">${s.source ? `<strong>Sumber · ${esc(s.source)}</strong>` : ""}<button type="button" id="printStory">Cetak berita</button>${cfg.contact ? `<a href="mailto:${esc(cfg.contact)}?subject=${encodeURIComponent("Koreksi " + s.title)}&amp;body=${encodeURIComponent(location.origin + link(s))}">Laporkan kekeliruan</a>` : ""}</div>`;
  const inline = (t) => miMarkup.inline(t);
  function paragraph(t) {
    const m = t
      .trim()
      .match(
        /^!\[([^\]]*)\]\((\/(?:media\/[a-f0-9]{48}|assets\/[a-z0-9_-]+)\.jpg)\)$/,
      );
    if (m)
      return `<figure><img loading="lazy" src="${m[2]}" alt="${esc(m[1])}"><figcaption>${esc(m[1])}</figcaption></figure>`;
    return miMarkup.block(t);
  }
  const thread = (s) =>
    s
      ? `<section class="panel discussion"><h3>Diskusi internal</h3>${map(s.thread || [], (n) => `<p><small>${esc(n.by)} · ${date(n.time)}</small><br>${esc(n.text)}</p>`)}${form("thread", input("Pesan untuk tim", "message", 800) + button("Kirim catatan"), "form", s.id)}</section>`
      : "";
  const metadata = (s) =>
    field("Sumber informasi", "source", s?.source, 200) +
    '<details class="seoPanel"><summary>SEO dan pratinjau pencarian <span id="seoScore"></span></summary><div class="seoFields">' +
    field("Slug berita", "slug", s?.slug, 100) +
    field("Deskripsi SEO", "seo", s?.seo, 160) +
    '<div class="metaPreview"><small>Pratinjau pencarian</small><strong></strong><small id="metaPath"></small><span></span></div><div id="seoHints"></div></div></details>';
  const editor = (editable) =>
    '<p hidden id="otherEditor" role="status"></p><small id="wordCount"></small>' +
    (editable
      ? `<div class="formatTools">${map(["Tebal", "Miring", "Subjudul", "Kutipan", "Tautan", "Foto"], (t, i) => `<button type="button" data-mark="${i}">${t}</button>`)}</div><div hidden id="inlinePhotos">${map([...db.library, ...Object.entries(seed.photos).map(([k, title]) => ({ image: "/assets/" + k + ".jpg", title }))], (m) => `<button type="button" data-inline="${esc(m.image)}" title="${esc(m.title)}"><img src="${esc(m.image)}" alt="${esc(m.title || "Pilih foto")}" loading="lazy"></button>`)}</div>`
      : "");

  function compose(f) {
    const el = f.elements,
      body = el.body;
    function count() {
      const words = body.value.trim().split(/\s+/).filter(Boolean).length;
      $("#wordCount").textContent =
        words + " kata · " + Math.ceil(words / 200) + " menit baca";
      $(".metaPreview strong").textContent = el.title.value || "Judul berita";
      $("#metaPath").textContent =
        location.host +
        "/berita/" +
        (f.dataset.id || "…") +
        "/" +
        (el.slug.value || el.title.value)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 100);
      $(".metaPreview span").textContent = (
        el.seo.value ||
        el.summary.value ||
        body.value.replace(/!\[.*?\]\(.*?\)|[*_#>]/g, "")
      ).slice(0, 160);
    }
    count();
    f.addEventListener("input", count);
    f.addEventListener("change", count);
    if (!el.cover) return;
    const wrap = (prefix, suffix, sample) => {
      const start = body.selectionStart,
        selected = body.value.slice(start, body.selectionEnd) || sample;
      body.setRangeText(
        prefix + selected + suffix,
        start,
        body.selectionEnd,
        "end",
      );
      body.focus();
      body.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length,
      );
      body.dispatchEvent(new Event("input", { bubbles: true }));
    };
    f.querySelectorAll("[data-mark]").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.mark;
          if (i === 5) {
            $("#inlinePhotos").hidden = !$("#inlinePhotos").hidden;
            return;
          }
          if (i === 4) {
            const url = prompt("Alamat tautan HTTPS", "https://");
            if (!url) return;
            if (!/^https:\/\/[^\s)]+$/.test(url))
              return toast("Masukkan alamat HTTPS.");
            wrap("[", "](" + url + ")", "Tautan");
            return;
          }
          wrap(
            ...[
              ["**", "**", "Tebal"],
              ["*", "*", "Miring"],
              ["\n\n## ", "\n\n", "Subjudul"],
              ["\n\n> ", "\n\n", "Kutipan"],
            ][i],
          );
        }),
    );
    f.querySelectorAll("[data-inline]").forEach(
      (b) =>
        (b.onclick = () => {
          wrap(
            "\n\n![",
            "](" + b.dataset.inline + ")\n\n",
            b.title || "Keterangan foto",
          );
          $("#inlinePhotos").hidden = true;
        }),
    );
    if (f.dataset.id && "BroadcastChannel" in window) {
      const channel = new BroadcastChannel("mi-editor-" + f.dataset.id);
      channel.onmessage = (e) => {
        const box = $("#otherEditor");
        box.hidden = e.data === "left";
        box.textContent =
          "Naskah ini juga dibuka di tab lain. Periksa versi sebelum menyimpan.";
        if (e.data === "open") channel.postMessage("here");
      };
      channel.postMessage("open");
      window.addEventListener(
        "pagehide",
        () => {
          channel.postMessage("left");
          channel.close();
        },
        { once: true },
      );
    }
  }
  function footer() {
    $(".footer-info b").textContent = "MediaIntelektual";
    const mail = (addr, txt) =>
      addr
        ? `<p>${txt}<br><a href="mailto:${esc(addr)}">${esc(addr)}</a></p>`
        : "";
    const contact = mail(cfg.contact, "Redaksi"),
      partner = mail(cfg.partner || cfg.contact, "Iklan dan kerja sama");
    const info = (key, value) => ($("#info-" + key).innerHTML = value);

    info("editors", $("#info-editors").innerHTML + contact);
    info(
      "corrections",
      "<p>Sertakan judul dan tautan berita yang perlu dikoreksi, bagian yang dipersoalkan, serta informasi pendukung.</p>" +
        contact,
    );
    info(
      "contact",
      (contact + partner ||
        "<p>Kontak resmi akan tersedia saat portal diluncurkan.</p>") +
        (cfg.online || user
          ? '<a class="btn" href="/lapor">Lapor kejadian</a>'
          : ""),
    );
    info(
      "ads",
      "<p>Penempatan iklan tersedia di beranda, kolom samping dan artikel.</p>" +
        partner,
    );
    info("jobs", "<p>Belum ada lowongan yang dibuka.</p>");
    info(
      "terms",
      "<p>Gunakan hanya informasi dan foto yang Anda berhak bagikan. Jangan unggah data sensitif. Komentar ditinjau sebelum ditampilkan dan laporan diteruskan ke tim redaksi untuk diperiksa.</p>",
    );
    info(
      "privacy",
      "<p>Tema, berita tersimpan dan riwayat baca disimpan di perangkat Anda. Server menyimpan kiriman, nama dan foto untuk ditinjau redaksi. Nama pada komentar yang disetujui ikut ditampilkan. Jumlah tayangan dihitung per berita.</p><p>Jika diaktifkan, layanan Google untuk analitik dan iklan dimuat setelah Anda mengizinkannya. Hapus pilihan di sini untuk mengatur ulang persetujuan pada kunjungan berikutnya.</p><button class='btn' data-reset-consent>Atur ulang persetujuan</button>" +
        contact,
    );
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-reset-consent]")) {
        localStorage.removeItem("mi.google");
        location.reload();
      }
    });
    if (!cfg.online && !db.uid)
      document
        .querySelectorAll('.site-footer a[href="/lapor"]')
        .forEach((a) => a.remove());
    const group = $(".footer-social");
    group.setAttribute("aria-label", "Media sosial");
    group.querySelectorAll("[data-social]").forEach((btn) => {
      const key = btn.dataset.social,
        url = cfg.social[key];
      if (!url) return btn.remove();
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", key);
      a.append(...btn.childNodes);
      btn.replaceWith(a);
    });
    if (!group.childElementCount) group.remove();
  }
  function google() {
    if (!cfg.online || (!cfg.ga && !cfg.publisher)) return;
    const allow = localStorage.getItem("mi.google");
    if (!allow) {
      const bar = document.createElement("aside");
      bar.className = "consentBar";
      bar.innerHTML =
        '<span>Izinkan Google memuat analitik dan iklan di perangkat ini?</span><button class="btn light" value="no">Tolak</button><button class="btn" value="yes">Izinkan</button>';
      bar.onclick = (e) => {
        if (!e.target.value) return;
        localStorage.setItem("mi.google", e.target.value);
        bar.remove();
        if (e.target.value === "yes") location.reload();
      };
      document.body.append(bar);
      return;
    }
    if (allow !== "yes") return;
    const load = (src) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.crossOrigin = "anonymous";
      document.head.append(s);
    };
    if (cfg.ga) {
      window.dataLayer = window.dataLayer || [];
      function tag() {
        window.dataLayer.push(arguments);
      }
      tag("js", new Date());
      tag("config", cfg.ga);
      load("https://www.googletagmanager.com/gtag/js?id=" + cfg.ga);
    }
    if (cfg.publisher && $(".adsbygoogle")) {
      load(
        "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
          cfg.publisher,
      );
      for (const slot of document.querySelectorAll(".adsbygoogle"))
        (window.adsbygoogle = window.adsbygoogle || []).push({});
    }
  }
  function setup() {
    if ($(".site-footer")) {
      footer();
      google();
    }
    if ($("#printStory")) $("#printStory").onclick = () => window.print();
    if ($("form[data-op=save]")) compose($("form[data-op=save]"));
    if (user)
      window.addEventListener("pageshow", (e) => {
        if (e.persisted) location.reload();
      });
  }
  return {
    login,
    password,
    avatar,
    panel,
    reportFilters,
    filters,
    matches,
    breaking,
    period,
    byline,
    details,
    inline,
    paragraph,
    thread,
    editor,
    metadata,
    setup,
  };
}
