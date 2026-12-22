# Penerbitan MediaIntelektual di Netlify

Gunakan cabang `demo-netlifys`. Situs [MediaIntelektual](https://mediaintelektual-demo.netlify.app/) memakai Netlify Functions, komponen database Laravel, PHP 8.4 dan Netlify Blobs. Perubahan dari simulasi browser lama tidak diimpor. Berita asli yang diterbitkan bisa dibaca siapa pun yang memiliki tautan, bahkan dalam mode pratinjau. Simpan materi rahasia sebagai draf.

## Peluncuran

1. Buka [/admin/](https://mediaintelektual-demo.netlify.app/admin/) atau [/redaksi/](https://mediaintelektual-demo.netlify.app/redaksi/). Gunakan jendela terpisah untuk dua peran. Segera ganti kata sandi awal melalui Akun. Simpan kunci autentikator di pengelola kata sandi pribadi lalu aktifkan verifikasi dua langkah. Setiap penyimpanan akun mencabut sesi perangkat lain. Sesi berlaku delapan jam.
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

- Basis data SQLite di store privat `mediaintel-editorial-v1` bernama `newsroom.sqlite`. Setiap penulisan memeriksa versi objek. Foto disimpan terpisah. Jadwal diperiksa saat ada permintaan dan oleh fungsi `clock` setiap lima menit. Periksa log fungsi.
- Sekitar pukul 01.00 WITA, fungsi menyalin basis data ke `backup-N.sqlite` berdasarkan tanggal UTC 1–31. Salinan dengan nomor sama akan ditimpa pada siklus berikutnya. Cadangan ini berada di layanan yang sama. Ekspor berkala seluruh store termasuk berkas foto ke tempat privat terpisah.
- Untuk pemulihan, hentikan penulisan, simpan salinan terbaru, periksa cadangan di lingkungan terisolasi dengan SQLite `PRAGMA integrity_check`, kosongkan tabel sesi pada salinan pemulihan, lalu pulihkan database beserta media terkait. Verifikasi akun dan berita sebelum menerima kiriman. Rollback deploy tidak mengembalikan isi database.
- Cocok untuk peluncuran terbatas. Tiap pembaruan termasuk tayangan berita menulis ulang snapshot SQLite. Pantau ukuran, latensi, konflik, log, konsumsi layanan dan galat. Pindahkan data ke database terkelola dan uji beban sebelum kampanye besar.
