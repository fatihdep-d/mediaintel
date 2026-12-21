@extends('base')
@section('title','Naskah berita')
@section('private')
@php($editable=!$s||($admin&&$s->status!=='Arsip')||in_array($s->status,['Draf','Revisi']))
<div class="paper"><section class="narrow">
<div class="flex"><a href="/ruang/berita">← Daftar berita</a><a href="/ruang">Dashboard</a></div>
<h1>{{$s?'Naskah berita':'Tulis berita'}}</h1>
@include('notices')
@if($report)<p class="notice">LP-{{$report->id}} · {{$report->location}} — {{$report->body}} Verifikasi informasi sebelum menerbitkan.</p> @endif
@if($s)<b>{{$s->status}}</b> @if($s->note)<p>Catatan admin — {{$s->note}}</p> @endif
@if($s->status==='Terbit')<a href="/berita/{{$s->id}}"> · Lihat di portal ↗</a> @endif
<img class="cover" src="{{$s->image}}" alt=""> @endif
<form class="form" action="/ruang/simpan{{$s?'/'.$s->id:''}}" method="post" enctype="multipart/form-data">@csrf
<label>Judul berita<input name="title" value="{{old('title',$s?->title??$report?->title)}}" maxlength="190" required @readonly(!$editable)></label>
<label>Kanal<select name="channel_id" required @disabled(!$editable)>@foreach($channels as $c)<option value="{{$c->id}}" @selected($c->id==old('channel_id',$s?->channel_id))>{{$c->name}}</option> @endforeach</select></label>
<label>Isi berita<textarea name="body" minlength="30" maxlength="40000" rows="12" required @readonly(!$editable)>{{old('body',$s?->body)}}</textarea></label>
@if($editable)
@include('file')
@if($admin)
<label>Waktu terbit (WITA)
<input type="datetime-local" name="when" aria-describedby="schedule-help" value="{{old('when',$s?->status==='Terjadwal'?date('Y-m-d\TH:i',strtotime($s->published_at)):'')}}">
<small id="schedule-help">Isi tanggal dan jam hanya untuk Jadwalkan. Tombol Terbitkan langsung menayangkan berita.</small>
</label>
@endif
<div class="actions">
<button class="light" name="status" value="Draf">Simpan draf</button>
@if($admin)
<button class="light" name="status" value="Terjadwal">Jadwalkan</button>
<button class="btn" name="status" value="Terbit" data-confirm="Terbitkan berita ini di portal sekarang?">Terbitkan</button>
@else
<button class="btn" name="status" value="Tinjauan">Ajukan ke admin</button>
@endif</div>
@endif
</form>
@if($s&&$admin)
<hr>
<form action="/ruang/berita/{{$s->id}}" method="post" class="form">@csrf
@if($s->status==='Tinjauan')
<label>Catatan untuk penulis<textarea name="note" maxlength="600"></textarea></label>
<button class="btn light" name="status" value="Revisi">Kembalikan untuk revisi</button>
@endif
@if($s->status==='Arsip')
<button class="btn" name="status" value="Draf">Pulihkan ke draf</button>
<button class="btn red" name="status" value="Hapus" data-confirm="Hapus berita dan komentarnya secara permanen?">Hapus permanen</button>
@else
<button class="btn red" name="status" value="Arsip" data-confirm="Arsipkan dan keluarkan dari portal?">Arsipkan berita</button>
@endif
</form>
@endif
</section></div>
@endsection
