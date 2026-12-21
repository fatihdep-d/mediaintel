<?php
return [
'required'=>'Kolom :attribute wajib diisi.','required_if'=>'Lengkapi :attribute untuk tindakan ini.',
'min'=>['string'=>':attribute minimal :min karakter.'],
'max'=>['string'=>':attribute maksimal :max karakter.','file'=>'Ukuran foto maksimal 3 MB.'],
'mimes'=>'Gunakan gambar JPG, PNG, atau WebP.','dimensions'=>'Ukuran gambar maksimal 6000 × 6000 piksel.',
'after'=>'Waktu terbit harus setelah waktu sekarang.','unique'=>':attribute sudah digunakan.','uploaded'=>'Gagal mengunggah foto. Periksa ukuran file.',
'attributes'=>['title'=>'judul','name'=>'nama','body'=>'isi','when'=>'waktu terbit','note'=>'catatan','assignee'=>'penulis','password'=>'kata sandi','location'=>'lokasi']
];
