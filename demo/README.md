# MediaIntelektual untuk presentasi

Branch `demo-netlifys` berisi simulasi lokal di browser. Siapa pun yang dapat membuka situs dapat memilih peran. Pakai teks, nama dan foto contoh. Perubahan hanya berlaku di browser dan alamat situs yang sama. Gunakan satu tab selama presentasi.

## Publikasi

- Hubungkan repositori ke situs Netlify baru. Pilih branch `demo-netlifys` dan gunakan direktori utama repositori sebagai base. Pengaturan di `netlify.toml` menjalankan `node demo/build.mjs` dan menerbitkan `dist`.
- Untuk unggahan manual, jalankan perintah tersebut dengan Node.js 22 atau lebih baru lalu unggah folder `dist` ke Netlify Drop. Jika memakai ZIP yang sudah dibangun, ekstrak dan unggah folder yang langsung berisi `index.html`, `_headers` dan `_redirects`.
- Hanya terbitkan isi `dist`. Tidak perlu mengatur database, PHP, token atau variabel .env. Berkas _redirects menangani akses langsung ke halaman internal.
- Uji dengan membuka ulang /admin, /redaksi dan /berita/?id=1 melalui bilah alamat. Matikan situs setelah presentasi jika sudah tidak diperlukan.

## Alur presentasi

1. Dari /, cari Makassar, baca artikel, simpan dan coba kirim komentar. Buat laporan di /lapor.
2. Pilih Admin di bagian atas atau buka /admin. Tekan Masuk. Setujui komentar dan tugaskan laporan ke Redaksi Demo.
3. Pilih Redaksi atau buka /redaksi dan tekan Masuk. Buka Laporan warga, pilih Tulis berita dari laporan, isi minimal 30 karakter lalu ajukan.
4. Masuk kembali sebagai Admin. Buka Tinjauan dan terbitkan naskah atau kembalikan dengan catatan. Berita terjadwal menggunakan WITA dan diperiksa saat halaman dimuat.
5. Buka portal untuk melihat hasil. Reset demo mengembalikan berita, akun, laporan, komentar, tema dan simpanan awal pada browser tersebut.

## Ruang iklan

Beranda memiliki satu ruang iklan di bawah berita utama (`home-banner`). Ruang kedua (`sidebar`) mengikuti Terpopuler atau Berita Terkait. Pada HP, keduanya menggunakan format horizontal. Mode Fokus menyembunyikan kolom samping.

Kedua ruang hanya menampilkan label Iklan. Belum ada skrip, ID penerbit, atau permintaan ke Google. Untuk integrasi mendatang, cari `data-ad-slot` di `demo/demo.js` dan `frontend/views`. Nama tersebut menandai posisi internal. Sesuaikan kebijakan keamanan konten di server yang digunakan saat integrasi iklan sudah disetujui.

## Pemeliharaan

Build menyalin aset dan lisensi asli, memuat ikon SVG dan membaca data berita dari DatabaseSeeder.php. Template interaktif di demo.js mengikuti struktur Blade. Perubahan layout Blade perlu disesuaikan secara manual. Foto dikompresi sebelum disimpan. Ruang localStorage terbatas, sehingga sebaiknya gunakan sedikit foto berukuran kecil.
