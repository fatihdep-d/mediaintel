@extends('base')
@section('title','Lapor kejadian')
@section('content')
<section class="narrow"><a href="/">← Beranda</a><h1>Lapor kejadian</h1><p>Ceritakan kejadian yang Anda lihat. Redaksi akan memeriksanya sebelum memutuskan tindak lanjut. Hindari mencantumkan data sensitif.</p>
@include('notices')
<form class="form" method="post" enctype="multipart/form-data">@csrf
<label>Nama pelapor<input name="name" maxlength="60" value="{{old('name')}}" required></label>
<label>Judul laporan<input name="title" maxlength="150" value="{{old('title')}}" required></label>
<label>Lokasi kejadian<input name="location" maxlength="120" value="{{old('location')}}" required></label>
<label>Detail kejadian<textarea name="body" minlength="15" maxlength="4000" rows="6" required>{{old('body')}}</textarea></label>
@include('file')
<button class="btn">{{$icon('send')}} Kirim laporan</button></form></section>
@endsection
