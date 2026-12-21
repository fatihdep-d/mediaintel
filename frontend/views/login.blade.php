@extends('base')
@section('title','Akses redaksi')
@section('private')
<div class="login"><section class="scene"><div><b>MediaIntelektual</b><h1>Ruang kerja redaksi</h1><p>Kelola berita, tinjau laporan warga, dan atur jadwal penerbitan.</p></div></section>
<div class="entry">@include('logo')<h1>Masuk</h1><p>Gunakan akun admin atau redaksi.</p>
@include('notices')
<form class="form" method="post">@csrf
<label>Nama pengguna<input name="username" autocomplete="username" required autofocus></label>
<label>Kata sandi<input name="password" type="password" autocomplete="current-password" required></label>
<label class="show"><input type="checkbox" data-pass> Tampilkan kata sandi</label>
<button class="btn">Masuk {{$icon('arrow-right')}}</button><a href="/">← Kembali ke portal</a>
</form></div></div>
@endsection
