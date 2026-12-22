# Penerbitan MediaIntelektual di Netlify

Gunakan cabang `demo-netlifys`. Situs [MediaIntelektual](https://mediaintelektual-demo.netlify.app/) memakai Netlify Functions, komponen database Laravel, PHP 8.4 dan Netlify Blobs. Perubahan dari simulasi browser lama tidak diimpor. Berita asli yang diterbitkan bisa dibaca siapa pun yang memiliki tautan, bahkan dalam mode pratinjau. Simpan materi rahasia sebagai draf.

## Peluncuran

1. Buka [/admin/](https://mediaintelektual-demo.netlify.app/admin/) atau [/redaksi/](https://mediaintelektual-demo.netlify.app/redaksi/). Gunakan browser terpisah untuk dua peran. Sesi lama berakhir saat migrasi keamanan pertama. Masuk dengan sandi saat ini. Dalam 15 menit, ganti sandi, masukkan kunci yang ditampilkan ke aplikasi autentikator berbasis waktu, lalu verifikasi enam angka. Jika 2FA sudah aktif, gunakan kode berikutnya. Simpan kode pemulihan sekali pakai di tempat pribadi. Akses kerja baru terbuka setelah verifikasi selesai.
2. Di Tim redaksi, buat akun masing-masing penulis. Perbarui bio, nama dan foto melalui Akun. Isi kontak resmi, tautan sosial dan identitas visual lewat Pengaturan. Tinjau informasi redaksi, privasi dan hak jawab sebelum membuka kiriman.
3. Siapkan berita dengan foto berizin, sumber, kredit dan deskripsi. Redaksi mengajukan naskah ke Admin. Admin memeriksa dan menerbitkan atau menjadwalkan dalam WITA. Menyimpan revisi sebagai draf mempertahankan versi yang tayang. Arsip mengeluarkannya dari portal. Gunakan perangkat pribadi karena cadangan teks tersimpan di browser sampai disimpan atau keluar.
4. Setelah ada berita asli dan email redaksi, aktifkan **Buka portal untuk publik** di Pengaturan. Ini menyembunyikan edisi contoh, membuka komentar dan laporan, mengaktifkan sitemap dan mengizinkan pengindeksan. Uji pembaca tanpa login, halaman artikel, pengiriman dan moderasi.
5. Untuk domain milik sendiri, pasang domain yang dikuasai penerbit di Netlify, periksa DNS dan HTTPS, lalu buka sitemap pada domain tersebut. Canonical mengikuti alamat situs. Verifikasi kepemilikan situs pada layanan Google yang digunakan.
6. Pada Iklan & analitik, isi ID pengukuran GA4 dan ID penayang AdSense resmi. Isi dan aktifkan masing-masing unit. Periksa `/ads.txt` dan uji izin pengunjung. Pastikan persetujuan dan ketentuan Google untuk wilayah pembaca terpenuhi sebelum mengaktifkan iklan. Kotak pilihan dasar ini belum terintegrasi dengan CMP tersertifikasi.

## Build dan pemeriksaan lokal

Siapkan Node 22+, PHP dengan GD, SQLite, mbstring dan WebP, Composer, curl serta tar. Jalankan di akar repositori.

```sh
npm ci
composer install --working-dir=backend --no-dev --prefer-dist --no-interaction
node server/bootstrap.mjs
node server/build.mjs
node demo/check.mjs
node server/check.mjs
node server/local.mjs
```

Bootstrap dijalankan sekali saja untuk instalasi lokal baru. Berkas akses di `.runtime/akses-awal.txt` harus tetap privat. Buka http://127.0.0.1:8253. Uji server memakai direktori sementara terpisah. Build produksi memakai `netlify.toml` dengan folder publik `release` dan fungsi di `netlify/functions`. Direktori `dist` hanya perantara. Deploy manual dari akar repositori setelah build menggunakan Netlify CLI yang terhubung ke situs yang benar.

Pada situs Netlify yang sudah berjalan, biarkan `MI_INITIALIZE` kosong. Hanya untuk situs baru dengan store kosong, build pertama dari mesin tepercaya dapat memakai `MI_INITIALIZE=1` untuk menyertakan hash awal di bundel fungsi privat. Buka portal, cek login, lalu build dan deploy ulang tanpa flag ini. Kredensial dan basis data tidak boleh masuk Git atau folder publik.

## Operasi dan cadangan

- Akun menampilkan perangkat, waktu masuk dan akhir sesi dalam WITA. Keluarkan satu perangkat atau semua perangkat lain. Penyimpanan akun mencabut sesi lain. Sesi kerja berlaku delapan jam.
- Lupa kata sandi membutuhkan nama pengguna, kode pemulihan dan kode autentikator aktif. Setelah reset, seluruh sesi dicabut. Masuk lagi dengan kode berikutnya dan buat kode pemulihan pengganti di Akun. Belum ada email pemulihan. Jika autentikator juga hilang, perlu verifikasi pemilik oleh pengelola di luar portal.
- Dashboard dan Berita menampilkan cadangan di perangkat ini. Pulihkan draf sesuai judul dan waktu WITA. Setiap tab menulis salinan terpisah. Penyimpanan manual membersihkan salinan tab itu. Keluar menghapus cadangan akun tersebut di browser. Simpan pekerjaan penting ke server sebelum keluar.
- Statistik Terbit menghitung versi yang masih tayang. Draf dan Terjadwal mencatat naskah kerja, termasuk revisi artikel yang sudah tayang. Angka tersebut bisa bertumpang tindih. Kalender mempertahankan tanggal tayang asli dan menampilkan jadwal revisi secara terpisah.
- Periksa aturan pembatasan trafik di log deploy Netlify. Fungsi portal membatasi 120 permintaan per menit per IP dan domain. Pembatasan aplikasi selama 10 menit berlaku untuk masuk, pemulihan dan kiriman. Periksa dampaknya pada jaringan bersama sebelum meningkatkan trafik.

- Basis data SQLite di store privat `mediaintel-editorial-v1` bernama `newsroom.sqlite`. Setiap penulisan memeriksa versi objek. Foto disimpan terpisah. Jadwal diperiksa saat ada permintaan dan oleh fungsi `clock` setiap lima menit. Periksa log fungsi.
- Sekitar pukul 01.00 WITA, fungsi menyalin basis data ke `backup-N.sqlite` berdasarkan tanggal UTC 1–31. Salinan dengan nomor sama akan ditimpa pada siklus berikutnya. Cadangan ini berada di layanan yang sama. Ekspor berkala seluruh store termasuk berkas foto ke tempat privat terpisah.
- Untuk pemulihan, hentikan penulisan, simpan salinan terbaru, periksa cadangan di lingkungan terisolasi dengan SQLite `PRAGMA integrity_check`, kosongkan tabel sesi pada salinan pemulihan, lalu pulihkan database beserta media terkait. Verifikasi akun dan berita sebelum menerima kiriman. Rollback deploy tidak mengembalikan isi database.
- Cocok untuk peluncuran terbatas. Tiap pembaruan termasuk tayangan berita menulis ulang snapshot SQLite. Pantau ukuran, latensi, konflik, log, konsumsi layanan dan galat. Pindahkan data ke database terkelola dan uji beban sebelum kampanye besar.

## Tahap 3 — Admin dan Redaksi

- **Statistik** menampilkan periode 7, 30 atau 90 hari dalam WITA. Pilih harian, mingguan atau bulanan, lalu tekan Terapkan. Excel dan PDF mengikuti periode serta izin akun. Redaksi melihat artikel sendiri. Admin juga melihat perbandingan penulis dan perkiraan pengunjung unik.
- Penghitungan pengunjung mulai ketika portal publik aktif. Cookie acak pihak pertama berlaku 90 hari. Server menyimpan hash per hari dan menghitung browser unik di tiap periode. Satu orang dengan beberapa perangkat dapat terhitung beberapa kali. Jumlah pengunjung harian tidak bisa dijumlahkan untuk memperoleh total bulanan. Sesi tim dikecualikan.
- **Berita** mendukung tindakan massal hingga 100 naskah. Pilih naskah dengan status yang sesuai. Perubahan versi atau satu pilihan yang tidak valid membatalkan seluruh tindakan. Mengarsipkan berita menarik versi publiknya.
- **Tulis berita** mendukung mode visual dan teks Markdown. Periksa kelengkapan, saran SEO, sumber dan kredit foto sebelum mengajukan naskah. Untuk membandingkan dua versi, buka Riwayat revisi dan bandingkan dengan isi editor. Pratinjau mencakup desktop, tablet, ponsel serta kartu beranda.
- Penulis bisa mengajukan koreksi atas berita sendiri. Persetujuan, permintaan revisi, penolakan serta penugasan masuk ke **Notifikasi** di aplikasi. Versi lama tetap tayang sampai koreksi diterbitkan. Tenggat dan jadwal berita mendesak memakai WITA.
- **Tim redaksi** mengatur izin pengajuan, unggah, dan penugasan. Perubahan izin mengakhiri sesi penulis. Pencabutan izin penugasan mengembalikan laporan ke Admin. **Pustaka media** mendukung perubahan metadata dan pengeluaran foto yang tidak sedang digunakan. Berkas tetap disimpan agar cadangan dapat dipulihkan.
- **Cadangan data** menampilkan cadangan otomatis, manual dan salinan pengaman. Sebelum memulihkan, hentikan penyuntingan tim, periksa pilihan dan status portal yang akan dipulihkan. Masukkan kata sandi Admin, ketik `PULIHKAN` lalu konfirmasi. Sistem memeriksa integritas SQLite, menyimpan salinan pengaman dan mengakhiri semua sesi. Data editorial, pengaturan termasuk status publik, statistik dan notifikasi kembali ke versi cadangan. Identitas, kata sandi, hak akses, pembatasan keamanan dan log aktivitas terkini dipertahankan. Foto disimpan terpisah. Cadangan manual dan pengaman tidak berganti otomatis. Pantau pemakaian penyimpanan.
