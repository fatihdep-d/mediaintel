# Panduan Admin dan Redaksi

## Masuk untuk pertama kali

1. Setelah HTTPS siap, buka `/admin/` untuk Admin atau `/redaksi/` untuk Redaksi. Akun awal instalasi baru bernama `admin` dan `redaksi`. Minta akses pribadi dari pengelola hosting melalui saluran aman.
2. Di **Akun**, ganti sandi awal dengan sandi unik minimal 12 karakter dan maksimal 72 byte. Masukkan kunci yang tampil ke aplikasi autentikator berbasis waktu, lalu masukkan enam angka verifikasi. Selesaikan dalam 15 menit atau masuk kembali.
3. Simpan kode pemulihan secara privat. Opsi lupa sandi memerlukan kode pemulihan dan kode autentikator. Setelah dipakai, buat kode pemulihan baru. Tinjau perangkat aktif, cabut sesi asing dan keluar ketika selesai.
4. Buat akun tersendiri untuk tiap anggota melalui **Tim redaksi**. Batasi izin unggah, pengajuan dan penugasan sesuai tugas.

## Admin • Persiapan portal

**Profil & kontak** (`/ruang/pengaturan`) mengatur teks logo, logo, favicon, nama perusahaan, penanggung jawab, alamat, telepon, profil, email redaksi dan kerja sama. Isi URL HTTPS resmi Instagram, Facebook, X, YouTube atau TikTok. Kosongkan kolom yang belum tersedia. Simpan lalu periksa halaman Tentang, Kontak dan bagian bawah halaman.

Biarkan **Buka portal untuk publik** tidak dicentang selama persiapan. Staf yang selesai verifikasi dapat melihat situs. Setelah memeriksa identitas, domain dan isi, masukkan email redaksi yang aktif serta terbitkan minimal satu berita asli. Centang opsi tadi dan simpan perubahan untuk meluncurkan portal. Periksa lagi dalam jendela privat. Matikan opsi itu bila perlu menutup akses.

## Admin • Iklan & Google

Buka `/ruang/iklan`. Semua kolom boleh kosong hingga tersedia akun resmi. Masukkan ID saja tanpa menempel skrip, sandi, token API atau kode autentikator.

| Layanan | Yang diisi | Pemeriksaan |
| --- | --- | --- |
| AdSense | ID penayang `ca-pub-` diikuti 16 angka. Isi ID numerik masing-masing unit dan centang posisi yang dipakai. | Setelah portal dibuka, cocokkan `/ads.txt` dengan [panduan AdSense](https://support.google.com/adsense/answer/7532444). Periksa status persetujuan situs di Google. |
| Analytics 4 | [ID pengukuran](https://support.google.com/analytics/answer/12270356) aliran data web berawalan `G-`. | Simpan, buka halaman publik, berikan persetujuan dan periksa laporan waktu nyata. |
| Search Console | Untuk metode tag HTML, salin nilai atribut `content` saja dari tag `google-site-verification`. | Buka portal lalu lakukan verifikasi di Google. Untuk properti Domain, gunakan [verifikasi DNS](https://support.google.com/webmasters/answer/9008080). Kirim `/sitemap.xml` setelah domain final aktif. |

Tiga lokasi iklan tersedia di beranda, kolom samping dan artikel. Pilih sebelum atau sesudah bagian terkait. Nonaktifkan unit untuk menyembunyikannya. Hapus ID penayang bila ingin menghilangkan entri penjual di ads.txt. Hapus ID Analytics untuk menonaktifkan pengukuran Google.

Portal menunggu persetujuan pembaca sebelum memuat skrip iklan dan analitik. Tinjau persyaratan privasi serta kebutuhan platform pengelolaan persetujuan untuk wilayah pembaca sebelum mengaktifkannya. Pengaturan ini tidak mendaftarkan akun atau menjamin persetujuan Google.

## Redaksi • Dari draf ke tayang

1. Tinjau **Notifikasi**, **Kalender editorial** dan **Laporan warga**. Verifikasi informasi dan izin foto sebelum menulis. Lindungi identitas pelapor.
2. Masuk ke **Berita** dan buat naskah. Isi judul, kanal, isi, gambar, keterangan dan kredit. Gunakan **Pustaka media** untuk foto yang sudah tersedia. Periksa ejaan, sumber, pranala dan deskripsi pencarian.
3. Tunggu tanda simpan berhasil sebelum berpindah halaman. Jika muncul konflik versi, salin perubahan ke tempat aman, buka ulang versi terbaru dan gabungkan secara manual.
4. Buka pratinjau, periksa foto dan judul pada ponsel, lalu ajukan ke Admin. Ikuti catatan revisi di Notifikasi. Versi yang telah tayang tetap dapat dibaca saat revisi masih menunggu persetujuan.

## Admin • Penerbitan dan pemeliharaan

- Periksa **Tinjauan**, kembalikan untuk revisi atau setujui publikasi. Periksa waktu terbit pada kalender. Cocokkan hasilnya di halaman pembaca setelah cron berjalan.
- Kelola kanal, berita mendesak, komentar dan penugasan laporan. Tinjau aktivitas staf dan statistik secara berkala.
- Buat **Cadangan data** sebelum perubahan besar. Pemulihan melalui menu memerlukan sandi dan konfirmasi `PULIHKAN`. Tindakan ini mengganti data editorial, konfigurasi serta statistik, membuat cadangan pengaman dan menutup sesi. Akun, izin dan riwayat aktivitas saat ini dipertahankan. Periksa ulang status publik dan ID Google setelah pemulihan. Untuk foto dan pemulihan server penuh, ikuti [panduan instalasi](INSTALASI-CPANEL.md).
