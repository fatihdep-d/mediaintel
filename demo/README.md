# MediaIntelektual untuk presentasi

Branch `demo-netlifys` berisi simulasi lokal di browser. Siapa pun yang dapat membuka situs dapat memilih peran. Pakai teks, nama dan foto contoh. Perubahan hanya berlaku di browser dan alamat situs yang sama. Gunakan satu tab selama presentasi.

## Publikasi

- Gunakan situs demo Netlify yang terhubung ke repositori. Pilih branch `demo-netlifys` dan gunakan direktori utama repositori sebagai base. Pengaturan di `netlify.toml` menjalankan `node demo/build.mjs` dan menerbitkan `dist`.
- Untuk unggahan manual, jalankan perintah tersebut dengan Node.js 22 atau lebih baru lalu unggah folder `dist` ke Netlify Drop. Jika memakai ZIP yang sudah dibangun, ekstrak dan unggah folder yang langsung berisi `index.html`, `_headers` dan `_redirects`.
- Hanya terbitkan isi `dist`. Tidak perlu mengatur database, PHP, token atau variabel .env. Berkas _redirects menangani akses langsung ke halaman internal.
- Uji dengan membuka ulang /admin, /redaksi dan /berita/?id=1 melalui bilah alamat. Matikan situs setelah presentasi jika sudah tidak diperlukan.

## Alur presentasi

1. Dari /, cari Makassar, baca artikel, simpan dan coba kirim komentar. Buat laporan di /lapor.
2. Buka menu Demo, pilih Masuk sebagai admin atau buka /admin. Tekan Masuk. Setujui komentar dan tugaskan laporan ke Redaksi Demo.
3. Buka menu Demo, pilih Masuk sebagai redaksi atau buka /redaksi dan tekan Masuk. Buka Laporan warga, pilih Tulis berita dari laporan, isi minimal 30 karakter, periksa Pratinjau lalu ajukan.
4. Masuk kembali sebagai Admin. Buka Tinjauan dan terbitkan naskah atau kembalikan dengan catatan. Berita terjadwal menggunakan WITA dan diperiksa saat halaman dimuat.
5. Buka portal untuk melihat hasil. Reset demo mengembalikan berita, akun, laporan, komentar, tema dan simpanan awal pada browser tersebut.

## Edisi demo

Blok Suara warga dan ruang iklan terpisah. Berita tambahan di `demo/edition.json` disisipkan sekali saat browser pertama kali membuka edisi ini. Sebagian foto ilustrasi digunakan kembali. Pilihan Editor, Sorotan Redaksi, dan kanal di beranda diisi otomatis. Grafik tujuh hari menyimulasikan distribusi total tayangan, tanpa pelacakan pengunjung.

Menu Aa mengatur ukuran huruf, jenis huruf dan mode fokus. Tombol WhatsApp membuka halaman berbagi tanpa mengirim pesan otomatis. Hanya versi bawaan 23 berita contoh yang mendapat tautan berbagi dengan metadata sosial di /berita/{id}/. Artikel yang diubah atau dibuat di browser ditandai lokal dan tombol berbagi dinonaktifkan. Halaman lama dengan parameter ?id= tetap dapat dibuka.

## Pemeliharaan

Build menyalin aset dan lisensi asli, memuat ikon SVG dan membaca data berita dari DatabaseSeeder.php. Tampilan demo di `demo.js` dan `edition.css` terpisah dari halaman Laravel. Foto dikompresi sebelum disimpan. Ruang localStorage terbatas, sehingga sebaiknya gunakan sedikit foto berukuran kecil.

## Pengujian ulang

- Jalankan `node demo/build.mjs` lalu `node --test demo/check.mjs`. Pengujian tidak memerlukan paket tambahan.
- Uji menu Demo dan Riwayat baca, ganti tema dan huruf, lalu buka artikel lain. Periksa galeri di /berita/1/.
- Di editor, pilih gambar utama, posisi potongan dan maksimal empat ilustrasi tambahan. Bandingkan tiga mode pratinjau. Setelah dua detik, muat ulang editor dan pastikan cadangan pulih. Cadangan bersifat lokal per akun dan naskah, termasuk satu naskah baru per akun atau laporan. Simpan draf sebelum mulai menulis naskah lain.
- Riwayat memuat delapan versi terdahulu. Pemulihan teks mempertahankan foto dan jadwal. Kalender menampilkan publikasi dan jadwal dalam WITA. Notifikasi merupakan daftar tugas saat halaman dibuka.
- Uji pada lebar 320, 360, 390, 768, 1024 dan 1366 piksel. Cek juga Safari pada perangkat nyata sebelum peluncuran.

## Penempatan iklan

Ruang contoh berlabel Iklan tersedia melalui `data-ad-slot` di `demo/reader.js`. Ukuran diatur oleh kontainer pada `demo/enhancements.css`. Nama penempatan ini adalah nama internal, bukan nomor unit Google.

| Penempatan | Lokasi | Area contoh |
|---|---|---|
| home-banner | Sesudah topik populer | 728 × 90, 468 × 60 atau hingga 320 × 100 |
| sidebar | Kolom samping mulai lebar layar 1024 piksel | Hingga 300 × 250 |
| article | Setelah isi artikel, sebelum tag | Mengikuti lebar kolom artikel |

Ruang kosong ini tidak memuat skrip, kuki, ID penerbit atau iklan aktif. Mode fokus menyembunyikan contoh. Tidak ada iklan di dashboard atau formulir laporan. Untuk integrasi produksi, gunakan unit responsif dari akun penerbit dan petakan ke penempatan yang dipilih. Ganti bingkai contoh sepenuhnya dengan unit resmi, jangan memotong unit atau menempatkan kontrol di atasnya. Jangan muat unit saat kolomnya tidak dirender. Periksa kebijakan privasi, persetujuan yang berlaku, ads.txt dari akun, kebijakan keamanan konten dan persetujuan domain sebelum aktivasi. Lihat [Bantuan AdSense](https://support.google.com/adsense/answer/12169212?hl=id) dan [ukuran responsif](https://support.google.com/adsense/answer/9183363?hl=id).

## Sebelum membuka portal untuk publik

Situs ini tetap simulasi dengan noindex dan CSP yang membatasi layanan eksternal. Jangan gunakan untuk mengumpulkan data nyata. Akses admin dan redaksi hanya pemilih peran. Gunakan aplikasi produksi dengan login dan otorisasi server, penyimpanan bersama untuk berita, foto, laporan dan komentar, serta penjadwalan di server. Uji publikasi dari perangkat berbeda, ganti berita dan statistik contoh, periksa sumber foto, tautan sosial dan kontak redaksi. Tinjau pengindeksan dan iklan hanya di domain produksi setelah verifikasi.
