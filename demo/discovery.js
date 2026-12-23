function discovery({ db, published, cfg, esc, map, q, p }) {
  const words = (text) =>
    new Set(
      (text.toLowerCase().match(/[\p{L}]{4,}/gu) || []).filter(
        (w) =>
          ![
            "dari",
            "dengan",
            "yang",
            "untuk",
            "dalam",
            "pada",
            "atau",
            "sebagai",
            "oleh",
            "akan",
            "lebih",
            "sudah",
            "jadi",
            "setelah",
            "menuju",
            "hingga",
            "saat",
            "masih",
            "kembali",
            "sejak",
            "contoh",
            "ilustrasi",
          ].includes(w),
      ),
    );
  const counts = new Map();
  for (const story of published) {
    const terms = words(story.title + " " + db.channels[story.channel - 1]);
    for (const term of terms) counts.set(term, (counts.get(term) || 0) + 1);
  }
  const topics = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(
      ([word]) =>
        published
          .map((s) =>
            s.title.match(/[\p{L}]+/gu)?.find((w) => w.toLowerCase() === word),
          )
          .find(Boolean) || word[0].toUpperCase() + word.slice(1),
    );
  const period = q.get("periode") === "week" ? "week" : "today";
  const ranked = [...published].sort(
    (a, b) => b[period] - a[period] || b.views - a.views || b.time - a.time,
  );
  function related(story) {
    const terms = words(story.title + " " + (story.summary || ""));
    return published
      .filter((s) => s.id !== story.id)
      .map((s) => {
        const shared = [...words(s.title + " " + (s.summary || ""))].filter(
          (w) => terms.has(w),
        ).length;
        return {
          story: s,
          score: shared * 3 + (s.channel === story.channel ? 2 : 0),
        };
      })
      .sort((a, b) => b.score - a.score || b.story.time - a.story.time)
      .map((item) => item.story);
  }
  const pages = {
    about: ["/tentang", "Tentang kami"],
    contact: ["/kontak", "Kontak"],
    editors: ["/tim-redaksi", "Tim redaksi"],
    privacy: ["/privasi", "Kebijakan privasi"],
    corrections: ["/koreksi", "Hak jawab dan koreksi"],
  };
  const address = cfg.contact
    ? '<a href="mailto:' + esc(cfg.contact) + '">' + esc(cfg.contact) + "</a>"
    : "";
  const mail = address || "Alamat email resmi belum tersedia.";
  const person = (u) =>
    '<div class="authorInfo">' +
    (u.avatar ? '<img alt="" src="' + esc(u.avatar) + '">' : "") +
    "<div><strong>" +
    esc(u.name) +
    "</strong><p>" +
    esc(u.bio || (u.role === "admin" ? "Administrator redaksi" : "Penulis")) +
    "</p>" +
    (published.some((s) => s.author === u.id)
      ? '<a href="/penulis/' + u.id + '">Daftar artikel</a>'
      : "") +
    "</div></div>";
  function info(name) {
    const content = {
      about:
        (cfg.company ? "<h2>" + esc(cfg.company) + "</h2>" : "") +
        (cfg.about ? "<p>" + esc(cfg.about) + "</p>" : "") +
        (cfg.publisherName
          ? "<p>Penanggung jawab · " + esc(cfg.publisherName) + "</p>"
          : "") +
        "<p>MediaIntelektual adalah portal berita yang berfokus pada Makassar dan Sulawesi Selatan. Pembaca dapat mengikuti kabar daerah, ekonomi, pendidikan, olahraga, dan isu nasional.</p><h2>Cara kerja redaksi</h2><p>Penulis menyiapkan naskah beserta sumber dan keterangan foto. Redaksi meninjau laporan warga dan naskah yang diajukan sebelum menerbitkan berita. Pembaruan disiapkan terpisah agar edisi sebelumnya tetap bisa dibaca.</p>",
      contact:
        (cfg.address ? "<p>" + esc(cfg.address) + "</p>" : "") +
        (cfg.telephone ? "<p>Telepon · " + esc(cfg.telephone) + "</p>" : "") +
        "<h2>Hubungi redaksi</h2><p>" +
        mail +
        "</p>" +
        (cfg.partner
          ? '<h2>Iklan dan kerja sama</h2><p><a href="mailto:' +
            esc(cfg.partner) +
            '">' +
            esc(cfg.partner) +
            "</a></p>"
          : "") +
        (cfg.online
          ? '<p><a href="/lapor">Kirim laporan warga</a></p>'
          : "<p>Formulir laporan warga dibuka saat portal diluncurkan.</p>") +
        map(
          Object.entries(cfg.social || {}).filter(([, url]) => url),
          ([label, url]) =>
            '<p><a target="_blank" rel="noopener noreferrer" href="' +
            esc(url) +
            '">' +
            esc(label) +
            "</a></p>",
        ),
      editors:
        "<p>Tim yang mengelola penerbitan dan menyiapkan berita untuk MediaIntelektual.</p>" +
        map(
          db.users.filter((u) => u.active),
          person,
        ),
      corrections:
        "<p>Gunakan hak jawab untuk menyampaikan tanggapan atas pemberitaan yang menyangkut Anda. Gunakan permintaan koreksi untuk menunjukkan informasi yang keliru.</p><h2>Cara mengajukan</h2><ol><li>Salin judul, tanggal terbit dan tautan artikel.</li><li>Tunjukkan bagian yang dipersoalkan. Sertakan tanggapan atau perbaikan yang diusulkan dan sumber pendukung.</li><li>Berikan nama serta cara menghubungi Anda. Hindari mengirim data pribadi yang tidak diperlukan.</li></ol><p>" +
        (address
          ? "Kirim permohonan ke " +
            address +
            " dengan subjek Hak jawab atau Koreksi."
          : "Saluran pengajuan belum tersedia pada pratinjau ini.") +
        "</p><p>Redaksi memeriksa permohonan dan sumber terkait sebelum memperbarui berita atau memuat tanggapan.</p>",
      privacy:
        '<h2>Data di perangkat</h2><p>Browser menyimpan tema, ukuran teks, daftar simpan, riwayat baca, dan pilihan analitik. Hapus simpanan atau riwayat melalui halamannya, atau bersihkan data situs. Cadangan naskah redaksi tersimpan di browser hingga dihapus atau keluar dari akun.</p><h2>Data di server</h2><p>Nama dan isi komentar yang disetujui tampil di artikel. Laporan, lokasi dan foto tersedia untuk tim yang menanganinya. Jangan kirim identitas atau foto sensitif. Konten dan kiriman tersimpan hingga dihapus oleh pengelola. Salinan dapat tetap berada dalam cadangan berkala.</p><p>Pada portal publik, cookie acak selama 90 hari membantu memperkirakan jumlah browser unik. Server menghitung tayangan dan memakai alamat IP untuk membatasi permintaan. Sesi redaksi memakai cookie dan informasi jenis perangkat untuk mengelola akses.</p><h2>Layanan lain</h2><p>Jika dikonfigurasi, iklan dan analitik Google dimuat setelah Anda mengizinkan. Tautan pihak ketiga mengikuti kebijakan masing-masing.</p><button class="btn light" data-reset-consent>Atur ulang persetujuan</button><p>Permintaan akses, koreksi atau penghapusan data dapat disampaikan kepada redaksi. ' +
        mail +
        "</p>",
    };
    return (
      '<article class="infoPage"><h1>' +
      pages[name][1] +
      "</h1>" +
      content[name] +
      '<nav aria-label="Informasi portal">' +
      map(
        Object.values(pages).filter(([path]) => path !== p),
        ([path, title]) => '<a href="' + path + '">' + title + "</a>",
      ) +
      "</nav></article>"
    );
  }
  function footer() {
    for (const [key, [path]] of Object.entries(pages)) {
      const b = document.querySelector(
        '.site-footer [data-info="' + key + '"]',
      );
      if (!b) continue;
      const a = document.createElement("a");
      a.href = path;
      a.append(...b.childNodes);
      b.replaceWith(a);
    }
  }
  return { topics, ranked, related, footer, pages, info };
}
