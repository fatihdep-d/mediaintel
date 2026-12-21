<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
class DatabaseSeeder extends Seeder
{
 public function run():void
 {
    $channels=['Daerah','Nasional','Ekobis','Hukum','Sulawesi','Olahraga','Pendidikan','Politik','Cek Fakta'];
    foreach($channels as $name)DB::table('channels')->insert(compact('name'));
    $data=[
    [5,'island','Menjaga Pesona Laut Sulawesi di Tengah Ramainya Wisata Bahari','Perahu wisata mulai merapat sejak pagi. Di tepi pantai, para pemandu mengingatkan pengunjung untuk membawa kembali sampah mereka dan menjaga jarak dari terumbu karang.','Warga menyusun giliran kunjungan agar perahu tidak menumpuk di satu teluk. Sebagian pemasukan dari perjalanan wisata disisihkan untuk membersihkan pesisir dan merawat jalur masuk.','Bagi pelaku wisata setempat, tantangannya adalah memberi ruang bagi nelayan untuk tetap bekerja saat jumlah pengunjung meningkat.'],
    [3,'port','Pelabuhan Makassar Perkuat Jalur Logistik Indonesia Timur','Pelaku usaha di Makassar mencoba pengiriman bersama untuk menekan ongkos angkut antarpulau.','Dalam skema ini, sejumlah produsen kecil berbagi ruang peti kemas. Jadwal keberangkatan disepakati jauh hari agar barang siap sebelum kapal merapat.','Koperasi akan mencatat waktu tempuh dan biaya setiap pengiriman sebagai bahan evaluasi.'],
    [1,'rain','BMKG Ingatkan Potensi Hujan Lebat di Sejumlah Wilayah Sulawesi','Warga memantau kondisi langit menjelang sore di Makassar. Hujan deras menjadi perhatian khusus bagi pengguna jalan.','Sejumlah komunitas mulai memetakan jalan yang sering tergenang saat hujan berlangsung lama.','Berita ini merupakan simulasi. Untuk informasi cuaca aktual, lihat kanal resmi BMKG.'],
    [6,'field','Pesepak Bola Muda Makassar Bersiap Hadapi Turnamen Antarkota','Latihan bersama digelar di lapangan terbuka menjelang kompetisi antarkota.','Tim pelatih membagi pemain dalam kelompok kecil untuk melatih operan pendek dan kerja sama.','Pertandingan persahabatan menjadi kesempatan terakhir untuk menguji susunan pemain.'],
    [7,'library','Perpustakaan Kampus Buka Ruang Belajar hingga Malam Hari','Mahasiswa kini memiliki pilihan ruang belajar setelah kelas sore berakhir.','Jam tambahan diprioritaskan bagi kelompok yang sedang mengerjakan tugas akhir.','Pengelola juga menambah sudut baca tenang dan tempat pengisian daya.'],
    [3,'coffee','Dari Kebun Toraja ke Kedai Kopi di Pusat Makassar','Kedai lokal mulai mencantumkan nama kebun pada pilihan kopi mereka.','Barista memperkenalkan perbedaan karakter biji kopi melalui sesi seduh bersama.','Pertemuan itu membuka percakapan tentang panen, pengolahan, dan pendapatan petani.'],
    [2,'rice','Desa Wisata Kembangkan Program Pertukaran Pemandu Lokal','Pemandu wisata dari sejumlah daerah bertukar pengalaman dalam mengelola kunjungan.','Salah satu topik yang dibahas adalah cara menjaga kenyamanan warga di sekitar tempat wisata.','Peserta akan menyusun panduan kunjungan untuk diuji di desa masing-masing.'],
    [4,'law','Pos Bantuan Hukum Hadir Lebih Dekat dengan Warga','Relawan membuka ruang konsultasi di balai warga setiap akhir pekan.','Pertanyaan masyarakat dicatat untuk menentukan kebutuhan pendampingan.','Layanan awal difokuskan pada pemahaman dokumen dan jalur pengaduan.'],
    [8,'office','Forum Warga Bahas Prioritas Pembangunan Daerah','Perwakilan warga menyiapkan usulan dalam rapat bersama di kantor kecamatan.','Persoalan transportasi dan akses ruang terbuka menjadi dua topik yang paling banyak dibahas.','Hasil rapat akan dirangkum untuk dibagikan kepada peserta.'],
    [9,'sea','Cek Fakta Foto Pantai yang Beredar di Media Sosial','Sebuah foto pantai dibagikan dengan keterangan lokasi yang berbeda-beda.','Dalam contoh pemeriksaan ini, redaksi membandingkan bentuk garis pantai dan menelusuri unggahan terdahulu.','Kesimpulan simulasi ini, lokasi belum dapat dipastikan dari gambar saja.'],
    [6,'ball','Liga Pelajar Kembali Bergulir Pekan Ini','Tim sekolah mulai mempersiapkan pemain untuk babak penyisihan.','Pertandingan digelar bergantian di dua lapangan.','Jadwal dibagi agar tidak mengganggu kegiatan sekolah.'],
    [3,'money','Pasar Modal dalam Sorotan Pelaku Usaha','Pelaku usaha meninjau perubahan pasar pada awal pekan.',' diskusi berfokus pada cara membaca data.','Peserta mengikuti lokakarya bersama.'],
    [1,'city','Ruang Publik dan Wajah Baru Pusat Kota','Warga memanfaatkan trotoar saat sore.','Penataan kawasan masih dibahas.','Masukan warga akan dipertimbangkan.']
    ];
    foreach($data as $i=>[$channel,$photo,$title,$first,$middle,$last]){
       $status=match($i){11=>'Tinjauan',12=>'Draf',default=>'Terbit'};
       DB::table('stories')->insert(['channel_id'=>$channel,'user_id'=>2,'title'=>$title,'image'=>"/assets/$photo.jpg",'status'=>$status,'body'=>implode("\n\n",[$first,$middle,$last]),'created_at'=>now()->subDays(1),'updated_at'=>now()->subMinutes(12+$i*23),'published_at'=>$status==='Terbit'?now()->subMinutes(12+$i*23):null,'views'=>[684,1523,2741,893,1753,1024,489,392,305,291,214,0,0][$i]]);
    }
    DB::table('reports')->insert(['title'=>'Jalan rusak dekat pasar','name'=>'Warga Makassar','location'=>'Makassar','body'=>'Terdapat beberapa lubang di jalan masuk pasar. Mohon ditinjau oleh redaksi.','created_at'=>now(),'updated_at'=>now()]);
    DB::table('settings')->insert([['name'=>'seed','value'=>'1'],['name'=>'tagline','value'=>'Portal Berita Indonesia']]);
 }
}
