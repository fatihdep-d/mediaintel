# MediaIntelektual

Untuk cabang `demo-netlifys`, ikuti [panduan Netlify dan ruang redaksi](demo/README.md). Petunjuk XAMPP di bawah hanya berlaku untuk demo lokal lama.

## Demo lokal XAMPP

Setelah clone dari GitHub, ikuti [panduan instalasi](MULAI-DI-SINI.txt) untuk memasang dependensi Laravel dengan Composer, membuat file `backend/.env`, dan menyiapkan database MySQL atau MariaDB. Simpan file akses dan kata sandi secara pribadi.

Jika instalasi sudah selesai, buka PowerShell di folder yang berisi `mulai.mjs` dan jalankan satu perintah.

```powershell
.\jalankan.cmd
```

Bisa juga klik dua kali jalankan.cmd. Biarkan jendela terminal terbuka. Tekan Ctrl+C di jendela itu untuk menghentikan aplikasi. Layanan MySQL XAMPP yang sudah ada di komputer tetap berjalan.

| Alamat | Kegunaan |
|---|---|
| http://127.0.0.1:5173 | Beranda dan semua halaman portal |
| http://localhost/phpmyadmin/index.php?route=/database/structure&db=mediaintel | phpMyAdmin bawaan XAMPP |
| 127.0.0.1 port 8000 | Laravel internal, akses browser langsung sengaja mendapat 404 |

## Akses privat

Buka AKSES-LOKAL.txt di sebelah folder mediaintel. Salin URL lengkap yang dimulai dengan http://127.0.0.1:5173/akses/ ke browser. Admin dan redaksi menggunakan alamat yang sama dengan akun berbeda. Alamat ini tidak ada di navigasi publik. Setelah lima kegagalan masuk, tunggu satu menit. Sesi berakhir setelah 90 menit tidak aktif. Untuk menguji dua peran sekaligus, gunakan jendela biasa dan privat.

Buka phpMyAdmin lewat XAMPP dengan Apache dan MySQL aktif. Pilih database mediaintel di panel kiri. Laravel memakai koneksi MySQL yang sama melalui akun mediaintel_app.

Jangan bagikan berkas akses, backend/.env, data sesi, cadangan database, atau folder aplikasi yang masih memuat rahasia. Pindahkan kredensial ke pengelola kata sandi pribadi. Jangan memublikasikan aplikasi atau membuka port ke jaringan luar. Gunakan data rekaan saat menguji.

## Skenario demo

1. Buka portal, pilih kanal, cari Makassar, buka artikel, ubah ukuran huruf, lalu simpan berita. Simpanan dan tema tersimpan pada browser itu saja.
2. Kirim komentar atau laporan warga beserta foto contoh JPG, PNG, atau WebP hingga 3 MB.
3. Masuk sebagai admin. Tinjau komentar dan setujui agar tampil. Di Laporan warga, pilih Ditugaskan dan nama penulis. Klik Perbarui.
4. Masuk sebagai redaksi. Pilih laporan, klik Tulis berita dari laporan, lengkapi naskah dan ajukan ke admin. Isi laporan tidak otomatis terbit.
5. Di Tinjauan admin, buka berita. Kembalikan dengan catatan untuk revisi atau terbitkan. Untuk penjadwalan, isi waktu WITA mendatang dan pilih Jadwalkan. Status otomatis diperiksa ketika ada permintaan berikutnya ke portal atau dashboard.
6. Muat ulang beranda. Berita yang terbit tampil pada bagian utama. Berita yang diarsipkan dapat dipulihkan ke draf. Penghapusan permanen dari arsip juga menghapus komentar terkait.
7. Periksa tabel stories di phpMyAdmin untuk melihat perubahan status.

## Struktur

- backend berisi Laravel 12, migrasi, pengendali, validasi, sesi dan pengaturan koneksi MariaDB melalui driver mysql.
- frontend berisi halaman Blade, CSS responsif, JavaScript, ikon dan gambar lokal. Node melayani aset publik dan meneruskan permintaan dinamis ke Laravel. Tidak perlu npm install.
- mulai.mjs memeriksa ketersediaan port, menyiapkan Laravel, lalu menjalankan kedua server aplikasi dengan satu perintah.
- MariaDB di 127.0.0.1 port 3306 menggunakan database mediaintel dan akun lokal mediaintel_app. Tabel inti adalah users, stories, channels, settings, reports dan comments. Gambar unggahan ada di backend/storage/app/private/photos.
- phpMyAdmin menggunakan instalasi XAMPP yang sudah ada. Konfigurasi global XAMPP tidak diubah.
- Komputer ini sudah memiliki PHP 8.2, Node 24, Composer dan layanan MySQL. Jika MySQL berhenti, aktifkan kembali layanan tersebut sebelum memulai. Jika port sedang digunakan, cek dulu apakah portal sudah aktif. Hindari menjalankan dua salinan.

## Batas demo

Data awal merupakan simulasi. Foto hanya ilustrasi, bukan dokumentasi lokasi. Statistik awal diisi untuk demo, lalu bertambah per pembukaan artikel. Notifikasi berupa daftar tugas pada dashboard. Email, pemulihan kata sandi melalui email, backup otomatis, dan penerapan untuk server publik belum disiapkan. Sebelum dipakai di luar komputer ini, lakukan peninjauan keamanan, pembaruan dependensi, pengelolaan kredensial dan HTTPS.

Sumber foto tercantum di frontend/licenses/foto.txt. Font Source Sans 3 dan ikon Lucide memiliki lisensi di folder yang sama.

