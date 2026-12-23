# Instalasi MediaIntelektual di cPanel

**Status awal** — Portal tertutup. Gunakan instalasi baru jika belum memiliki berita resmi. Simpan salinan instalasi lama dan database sebelum mengganti situs. Siapkan lokasi uji terpisah bila sudah ada situs di domain tujuan.

## 1. Persiapan hosting

- Siapkan PHP web dan CLI versi 8.2 ke atas dengan PDO MySQL, mbstring, OpenSSL, GD (JPEG, PNG, WebP), zlib, fileinfo, XML, DOM dan ekstensi standar Laravel. Paket sudah berisi vendor. Sediakan akses Terminal atau SSH untuk Artisan dan Cron Jobs. Jika fitur itu dibatasi, minta bantuan penyedia hosting.
- Gunakan MySQL 8 dengan InnoDB dan utf8mb4. Buat database kosong dan satu pengguna yang hanya diberi hak pada database tersebut, termasuk pembuatan tabel. Catat nama lengkap dengan awalan akun cPanel. MySQL 8 telah diuji lokal. Uji kompatibilitas secara terpisah bila hosting memakai MariaDB.
- Gunakan Apache atau server kompatibel dengan .htaccess dan mod_rewrite. Mulai dengan batas memori 256 MB dan post_max_size minimal 8 MB. Pantau penggunaan memori saat membuat cadangan.
- Setelah ada domain, siapkan root dokumen kosong tersendiri melalui [Domains di cPanel](https://docs.cpanel.net/cpanel/domains/domains/). Hindari berbagi root dengan situs lain. Gunakan satu nama host utama dan siapkan DNS sesuai petunjuk hosting. Gunakan subdomain uji dengan database terpisah bila diperlukan.

## 2. Penempatan berkas

1. Unggah ZIP ke folder sementara privat di direktori home akun dan ekstrak di sana. Aktifkan tampilan berkas tersembunyi. Jangan mengekstrak langsung ke situs aktif.
2. Pindahkan folder `mediaintel` ke `/home/USER/mediaintel`. Bagian ini harus berada di luar semua root dokumen.
3. Salin **isi** `public_html` termasuk `.htaccess` ke root kosong domain. Susunan bawaan memakai dua folder sejajar. Ganti USER sesuai akun.

```text
/home/USER/
  mediaintel/         aplikasi, .env, database, storage, vendor, artisan
  public_html/        index.php, .htaccess, aset dan lisensi
```

Jika root domain berada di `/home/USER/domain.id`, susunan sejajar tetap bekerja. Untuk root yang lebih dalam, sesuaikan ketiga referensi `../mediaintel/` di index.php agar menuju folder privat. Pertahankan pengaturan versi PHP yang dikelola hosting. Hanya pengguna PHP akun yang perlu hak tulis ke `storage` dan `bootstrap/cache`. Jangan memberi izin 777. Jangan membuat tautan publik ke storage.

## 3. Konfigurasi privat

Salin `mediaintel/.env.example` ke `mediaintel/.env`. Batasi akses kepada pemilik akun. Isi nilai sebenarnya. Gunakan alamat HTTPS persis seperti yang dibuka pengunjung, tanpa garis miring di akhir atau subfolder. Pastikan sertifikat valid melalui [SSL/TLS Status](https://docs.cpanel.net/cpanel/security/ssl-tls-status/) sebelum memasukkan kredensial. Gunakan AutoSSL bila disediakan. Aplikasi memeriksa HTTPS dan host. Bila memakai proksi TLS, pastikan sambungan sampai origin juga HTTPS.

```dotenv
APP_ENV=production
APP_DEBUG=false
APP_URL=https://domain-anda.invalid
DB_CONNECTION=mysql
DB_HOST=localhost
DB_PORT=3306
DB_DATABASE=USER_portal
DB_USERNAME=USER_redaksi
DB_PASSWORD="ganti-dengan-sandi-database"
```

Pertahankan pengaturan lain dari template. Dari Terminal, pastikan `php -v` menunjuk ke versi yang sesuai. Pada pemasangan baru saja, jalankan dari folder privat dan simpan salinan APP_KEY di pengelola rahasia terpisah.

```sh
cd /home/USER/mediaintel
php artisan key:generate --force
php artisan mi:install
php artisan schedule:list
```

`mi:install` otomatis membuat tabel. Untuk phpMyAdmin, boleh impor `database/mediaintel.sql` ke database kosong terlebih dahulu, lalu tetap jalankan `mi:install` untuk mengisi konfigurasi dan akun. SQL hanya berisi struktur dan baris pengunci. Jangan jalankan seeder atau migrasi bawaan Laravel.

**Pilihan migrasi SQLite** — Jika ada data lama, gantikan perintah `mi:install` biasa dengan perintah berikut pada database kosong. Aktifkan pdo_sqlite untuk CLI. Ambil salinan konsisten yang sudah diperiksa dan folder JPEG dengan nama asli. Hentikan perubahan editorial selama pengambilan salinan terakhir.

```sh
php artisan mi:install --sqlite=/home/USER/sumber/newsroom.sqlite --media=/home/USER/sumber/media
```

Cocokkan jumlah naskah, versi tayang dan foto dengan sumber. Periksa juga komentar, statistik, kontak dan pengaturan lama. Sandi staf diganti, sesi lama tidak dipindahkan dan autentikator harus didaftarkan ulang. Simpan sumber dengan aman di luar server web. Jangan sertakan database asli dalam paket distribusi.

## 4. Akses dan jadwal

- Ambil akses acak di `storage/app/private/initial-accounts.json` lewat File Manager privat. Pindahkan ke pengelola sandi dan hapus berkas akses dari server. Segera aktifkan kedua akun sesuai [panduan tim](PANDUAN-REDAKSI.md).
- Pastikan `/` menampilkan halaman persiapan (HTTP 503), `/admin/` dan `/redaksi/` bisa dibuka, dan `/robots.txt` melarang perayapan. Jika muncul 403 pada login, periksa kecocokan host, protokol dan APP_URL. Jika 500, periksa log privat, versi PHP, hak tulis dan dukungan .htaccess.
- Di [Cron Jobs](https://docs.cpanel.net/cpanel/advanced/cron-jobs/) pilih jadwal setiap menit (lima kolom berisi `*`). Isi kolom perintah dengan baris berikut. Ganti USER dan jalur PHP CLI sesuai hosting. Pantau dan rotasi log.

```sh
cd /home/USER/mediaintel && /usr/local/bin/php artisan schedule:run >> /home/USER/mediaintel/storage/logs/cron.log 2>&1
```

Penjadwal memeriksa penerbitan setiap menit dan membuat cadangan harian pukul 01.15 WITA. Periksa hasil penerbitan terjadwal serta file cadangan pertama. Jika paket hosting membatasi frekuensi cron, sepakati toleransi keterlambatan dengan redaksi.

## 5. Cadangan dan pemulihan

`php artisan mi:backup` membuat arsip terenkripsi di `storage/app/private/backups`. Sistem menyimpan 31 cadangan harian terakhir. Pantau ruang untuk cadangan manual dan pengaman. Arsip meliputi data editorial, akun, pengaturan dan statistik. Sesi dan penghitung pembatasan akses dikecualikan.

Simpan salinan arsip, folder `storage/app/private/media` dan `documents` secara berkala di luar hosting. Amankan `.env` dan APP_KEY secara terpisah. Folder documents disediakan untuk berkas privat. Foto dilayani melalui aplikasi. Jangan menghapus foto lama yang mungkin diperlukan cadangan.

Untuk pemulihan penuh, gunakan pemasangan terpisah dengan database kosong, APP_KEY asli dan salinan folder privat. Jangan jalankan key:generate atau mi:install. Letakkan arsip di backups lalu gunakan nama sebenarnya.

```sh
php artisan mi:restore backup-manual-1234567890123.enc --confirm=PULIHKAN
```

Portal hasil pemulihan penuh selalu tertutup. Periksa akses staf, gambar, naskah dan jadwal sebelum mengaktifkan cron dan membuka akses. Jika pemulihan gagal, pertahankan situs sebelumnya dan periksa kunci, arsip dan log. Jangan menimpa sumber asli.

## 6. Pemeriksaan akhir

- [ ] Pastikan HTTPS, domain utama, pengalihan HTTP, larangan akses ke .env serta tiadanya pesan debug. Tanyakan perlindungan DDoS, batas sumber daya dan backup hosting kepada penyedia.
- [ ] Uji dua peran dengan 2FA, hak akses, unggah foto, tinjauan, penjadwalan, pencarian, kiriman pembaca dan pemulihan di lingkungan uji.
- [ ] Periksa tampilan ponsel dan desktop, aksesibilitas, kinerja dan beban pada hosting dengan izin penyedia. Uji lokal tidak mengukur kapasitas produksi.
- [ ] Isi kontak resmi dan identitas yang disetujui. Verifikasi izin konten, kredit foto, kebijakan privasi dan mekanisme persetujuan. Singkirkan semua data uji. Pastikan berita tayang benar-benar asli.
- [ ] Buka portal dari Admin saat siap. Uji sebagai pengunjung tanpa sesi. Periksa artikel, kontak, login, `/robots.txt`, `/sitemap.xml` dan `/ads.txt` pada host final. Lanjutkan verifikasi Google sesuai panduan tim.
- [ ] Jika ada kendala, matikan mode publik, jeda cron saat memulihkan data dan kembalikan pasangan kode serta database terakhir yang sudah diuji. Pertahankan cadangan sebelum peralihan.
