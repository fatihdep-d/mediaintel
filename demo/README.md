# MediaIntelektual untuk presentasi

Branch `demo-netlifys` berisi simulasi lokal di browser. Siapa pun yang dapat membuka situs dapat memilih peran. Pakai teks, nama dan foto contoh. Perubahan hanya berlaku di browser dan alamat situs yang sama. Gunakan satu tab selama presentasi.

## Publikasi

- Hubungkan repositori ke situs Netlify baru. Pilih branch `demo-netlifys` dan gunakan direktori utama repositori sebagai base. Pengaturan di `netlify.toml` menjalankan `node demo/build.mjs` dan menerbitkan `dist`.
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

Blok Suara warga menggantikan ruang iklan kosong. Berita tambahan di `demo/edition.json` disisipkan sekali saat browser pertama kali membuka edisi ini. Sebagian foto ilustrasi digunakan kembali. Pilihan Editor, Sorotan Redaksi, dan kanal di beranda diisi otomatis. Grafik tujuh hari menyimulasikan distribusi total tayangan, tanpa pelacakan pengunjung.

Menu Aa mengatur ukuran huruf, jenis huruf dan mode fokus. Tombol WhatsApp membuka halaman berbagi tanpa mengirim pesan otomatis. Tautan ke artikel yang dibuat atau diubah di perangkat ini tidak memindahkan isi artikel ke browser lain.

## Pemeliharaan

Build menyalin aset dan lisensi asli, memuat ikon SVG dan membaca data berita dari DatabaseSeeder.php. Tampilan demo di `demo.js` dan `edition.css` terpisah dari halaman Laravel. Foto dikompresi sebelum disimpan. Ruang localStorage terbatas, sehingga sebaiknya gunakan sedikit foto berukuran kecil.
