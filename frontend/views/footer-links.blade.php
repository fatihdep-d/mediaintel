<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      @include('logo')
      <p>Berita dan cerita warga dari Makassar dan seluruh Sulawesi Selatan.</p>
      <div class="footer-social" role="group" aria-label="Media sosial contoh">
        <button data-social="Instagram" aria-label="Instagram (demo)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.4"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.7" cy="6.5" r="1.25" fill="currentColor" stroke="none"/></svg>
        </button>
        <button data-social="Facebook" aria-label="Facebook (demo)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 22v-9h3.1l.6-3.6H14V7c0-1.1.5-1.8 2-1.8h2V2a25 25 0 0 0-3.2-.2c-3.3 0-5.1 2-5.1 5.2v2.4H6.4V13h3.3v9Z"/></svg>
        </button>
        <button data-social="X" aria-label="X (demo)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2 3h6.2l5.1 6.8L19.1 3h2.3l-7 8.2L22 21h-6.2l-5.4-7.1L4.3 21H2l7.3-8.6ZM5.4 4.7l11.3 14.6h1.9L7.3 4.7Z"/></svg>
        </button>
        <button data-social="YouTube" aria-label="YouTube (demo)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 4.5c-8.5 0-9.7.4-10.3 3.2a24 24 0 0 0 0 8.6c.6 2.8 1.8 3.2 10.3 3.2s9.7-.4 10.3-3.2a24 24 0 0 0 0-8.6C21.7 4.9 20.5 4.5 12 4.5ZM10 8.7v6.6l5.8-3.3Z"/></svg>
        </button>
        <button data-social="TikTok" aria-label="TikTok (demo)">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2h3.5c.2 2.8 2 4.7 4.9 5v3.6a9 9 0 0 1-4.9-1.5V16a6.5 6.5 0 1 1-7.3-6.4v3.7a2.9 2.9 0 1 0 3.8 2.8Z"/></svg>
        </button>
      </div>
    </div>
    <section class="footer-group">
      <h3>Tentang</h3>
      <div class="footer-list" id="footer-about">
        <button data-info="about">Tentang kami</button>
        <button data-info="editors">Tim redaksi</button>
        <button data-info="guide">Pedoman media siber</button>
        <button data-info="corrections">Hak jawab &amp; koreksi</button>
        <button data-info="jobs">Karier</button>
      </div>
    </section>
    <section class="footer-group">
      <h3>Kanal berita</h3>
      <div class="footer-list footer-channels" id="footer-channels">
        @include('footer-channels')
      </div>
    </section>
    <section class="footer-group">
      <h3>Layanan pembaca</h3>
      <div class="footer-list" id="footer-services">
        <a href="/lapor"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h5l12-5v16L8 15H3Z M8 9v6m-3 0 2 6h3l-2-6"/></svg>Lapor kejadian</a>
        <button data-info="contact"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg>Hubungi kami</button>
        <button data-info="ads"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20M9 9v11"/></svg>Pasang iklan</button>
        <a href="/?indeks=1"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/></svg>Indeks berita</a>
        <a href="/?simpan=" data-saved><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5Z"/></svg>Berita tersimpan</a>
      </div>
    </section>
  </div>
  <div class="footer-coast" aria-hidden="true"></div>
  <div class="footer-base">
    <div class="wrap footer-end">
      <span>© {{now()->year}} MediaIntelektual</span>
      <div class="footer-legal">
        <button data-info="privacy">Privasi</button>
        <button data-info="terms">Ketentuan penggunaan</button>
      </div>
      <a href="#atas" class="footer-top" aria-label="Kembali ke atas">
        <span>Kembali ke atas</span>
        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>
      </a>
    </div>
  </div>
  <dialog class="footer-info" aria-labelledby="footer-title">
    <button type="button" aria-label="Tutup" autofocus><svg viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
    <b>MediaIntelektual · Demo</b>
    <h2 id="footer-title"></h2>
    <div class="footer-body"></div>
  </dialog>
  <template id="info-about">
    <p>MediaIntelektual menyajikan kabar dari Makassar dan Sulawesi Selatan. Pembaca dapat mengikuti isu daerah, ekonomi, pendidikan, olahraga, dan politik melalui kanal berita.</p>
    <p>Artikel, foto ilustrasi, dan statistik awal di situs demo ini merupakan contoh.</p>
  </template>
  <template id="info-editors">
    <p>Penulis menyusun naskah dan memeriksa laporan warga. Editor meninjau isi, sumber, dan foto sebelum berita terbit. Nama penulis dan waktu terbit tercantum di halaman artikel.</p>
    <p>Kontak redaksi contoh<br><strong>redaksi@mediaintelektual.example</strong></p>
  </template>
  <template id="info-guide">
    <p>Periksa informasi dengan sumber yang dapat dikonfirmasi. Pisahkan fakta dari opini dan beri kesempatan kepada pihak terkait untuk menanggapi.</p>
    <p>Jaga identitas anak dan korban. Gunakan foto yang boleh dibagikan dan beri keterangan jika foto hanya ilustrasi.</p>
  </template>
  <template id="info-corrections">
    <p>Untuk mengajukan koreksi atau hak jawab, sertakan judul dan tautan berita, bagian yang perlu ditinjau, serta penjelasan atau bukti pendukung.</p>
    <p>Alamat contoh<br><strong>redaksi@mediaintelektual.example</strong></p>
    <p>Demo ini tidak menerima kiriman email. Jangan sertakan data pribadi.</p>
  </template>
  <template id="info-jobs">
    <p>Belum ada lowongan yang dibuka. Situs demo ini tidak menerima CV, portofolio, atau dokumen pribadi.</p>
  </template>
  <template id="info-contact">
    <p>Alamat berikut hanya contoh dan tidak menerima email.</p>
    <p>Redaksi<br><strong>redaksi@mediaintelektual.example</strong></p>
    <p>Iklan dan kerja sama<br><strong>mitra@mediaintelektual.example</strong></p>
    <a class="btn" href="/lapor">Coba lapor kejadian</a>
  </template>
  <template id="info-ads">
    <p>Ruang iklan tersedia di antara daftar berita dan di kolom samping. Penempatan di situs ini hanya ilustrasi. Tidak ada transaksi atau pemesanan iklan.</p>
    <p>Kontak kerja sama contoh<br><strong>mitra@mediaintelektual.example</strong></p>
  </template>
  <template id="info-privacy">
    <p>Tema dan daftar berita tersimpan di browser ini. Pada demo Netlify, browser juga menyimpan perubahan berita, foto unggahan, laporan, dan komentar.</p>
    <p>Gunakan data rekaan. Pilih <strong>Reset demo</strong> pada bilah atas untuk mengembalikan data contoh di browser ini.</p>
  </template>
  <template id="info-terms">
    <p>Portal ini adalah simulasi. Gunakan data contoh dan gambar yang Anda miliki atau berhak bagikan. Hindari mengirim informasi pribadi dan laporan darurat.</p>
    <p>Komentar muncul setelah admin menyetujuinya. Laporan warga perlu diperiksa sebelum menjadi berita.</p>
  </template>
  <template id="info-social">
    <p>Akun contoh <strong>@mediaintelektual.demo</strong></p>
    <p>Belum ada akun resmi yang ditautkan di situs demo ini.</p>
  </template>
</footer>
