# MediaIntelektual untuk cPanel

Cabang `production-cpanel` memakai Laravel 12, MySQL dan penyimpanan lokal. Portal tertutup saat dipasang. Pengelola mengisi profil, kontak, tautan sosial dan layanan Google di ruang Admin. Instalasi baru dimulai tanpa artikel dan tanpa akun dengan sandi bawaan.

- [Pemasangan, migrasi dan pemulihan](docs/INSTALASI-CPANEL.md)
- [Panduan Admin dan Redaksi](docs/PANDUAN-REDAKSI.md)
- [Skema MySQL](backend/database/mediaintel.sql)

## Membuat ZIP

Jalankan dari checkout bersih dengan PHP 8.2+, GD dengan WebP, ZipArchive, Composer 2, Node.js 22+ dan npm. Direktori `demo/` memuat sumber antarmuka yang digunakan kembali. Hanya hasil build dan dependensi produksi yang masuk ke paket.

```sh
composer install --working-dir=backend --no-dev --prefer-dist --optimize-autoloader --no-interaction
npm ci
node server/build.mjs
node demo/check.mjs
php server/package.php
```

Hasilnya `release/MediaIntelektual-cPanel.zip`. Cocokkan SHA-256 dari perintah terakhir setelah transfer. Folder `dist` dan `release` sendiri tidak dapat dipakai sebagai situs statis.

## Uji pengembang

Gunakan hanya database khusus pengujian. Salin `backend/.env.example` ke `backend/.env`, set `APP_ENV=local`, `APP_URL=http://127.0.0.1:8365`, `DB_HOST=127.0.0.1`, port dan akun MySQL lokal. Jalankan `php backend/artisan key:generate`.

- Untuk uji integrasi, siapkan database kosong bernama `mi_rehearsal` dan arahkan `DB_DATABASE` ke sana. Aktifkan pdo_sqlite. Jalankan `php server/check.php` sekali. Uji ini mengisi database dan membuat media uji di `.runtime/`. Gunakan lingkungan baru untuk mengulang.
- Untuk uji browser, pilih database lokal kosong lain, jalankan `php backend/artisan mi:install` dan `php -S 127.0.0.1:8365 -t backend/public server/router.php`. Buka `/admin/` dan `/redaksi/`. Jangan gunakan server pengembangan ini untuk akses publik.

Simpan data uji, berkas akses dan kunci di luar Git. Jalankan kembali pengujian domain serta pemeriksaan kapasitas pada hosting yang dipilih sebelum membuka portal.

