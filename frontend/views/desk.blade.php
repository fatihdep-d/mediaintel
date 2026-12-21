@extends('base')
@section('title',$menu[$page][1])
@section('private')
<div class="workspace">
<aside class="side">@include('logo')
<div class="who"><strong>{{auth()->user()->name}}</strong><small>{{$admin?'Administrator':'Redaksi'}}</small></div>
<nav>@foreach($menu as $key=>[$symbol,$label])<a href="/ruang/{{$key}}" class="{{$page===$key?'on':''}}">{{$icon($symbol)}} {{$label}}</a> @endforeach</nav>
<a href="/">{{$icon('arrow-left')}} Buka portal</a>
<form action="/ruang/keluar" method="post">@csrf<button>{{$icon('log-out')}} Keluar</button></form>
</aside>
<main class="board">
<div class="flex"><div><b>MediaIntelektual / {{$admin?'Admin':'Redaksi'}}</b>
<h1>{{$menu[$page][1]}} {{$page==='ringkasan'?($admin?'admin':'redaksi'):''}}</h1></div>
<a class="btn" href="/ruang/tulis">{{$icon('pen-line')}} Tulis berita</a></div>
@include('notices')
@if($page==='ringkasan')
<p>Selamat datang, {{auth()->user()->name}}. Berikut ringkasan {{$admin?'aktivitas redaksi':'berita Anda'}}.</p>
<div class="stats">
@foreach(['Terbit','Tinjauan','Revisi','Draf','Terjadwal','Arsip'] as $key)
<a href="/ruang/berita?status={{$key}}">{{$key}}<strong>{{$stats[$key]??0}}</strong></a>
@endforeach</div>
@php
$tasks=$admin?[
    ['/ruang/tinjauan',$stats['Tinjauan']??0,'naskah menunggu tinjauan'],
    ['/ruang/laporan',$reports->where('status','Baru')->count(),'laporan warga baru'],
    ['/ruang/komentar',$comments->where('approved',false)->count(),'komentar perlu diperiksa']
]:[
    ['/ruang/berita?status=Revisi',$stats['Revisi']??0,'naskah perlu direvisi'],
    ['/ruang/laporan',$reports->where('status','Ditugaskan')->count(),'laporan ditugaskan kepada Anda']
];
@endphp
@if(array_sum(array_column($tasks,1)))
<div class="panel attention"><h3>{{$icon('bell')}} Perlu ditindaklanjuti</h3>
@foreach($tasks as [$to,$count,$message])
@if($count)<a href="{{$to}}">{{$count}} {{$message}} →</a> @endif
@endforeach
</div>
@endif
<div class="panel"><div class="flex"><h3>Tayangan berita</h3><strong>{{number_format($views,0,',','.')}} tayangan</strong></div>
@php($top=$rows->where('status','Terbit')->sortByDesc('views')->take(4))
@forelse($top as $row)
<div class="chart"><a href="/berita/{{$row->id}}">{{Str::limit($row->title,43)}}</a><progress value="{{$row->views}}" max="{{max(1,$top->max('views'))}}"></progress><small>{{$row->views}}</small></div>
@empty<p>Belum ada tayangan berita terbit.</p> @endforelse
<small>Angka awal adalah data demo. Setiap pembukaan artikel menambah satu tayangan.</small></div>
<div class="flex"><h2>Berita terbaru</h2><a href="/ruang/berita">Lihat semua →</a></div>
@endif
@if(in_array($page,['berita','ringkasan','tinjauan']))
@if($page==='berita')
<form class="actions"><input name="q" placeholder="Cari judul berita" value="{{request()->string('q')}}"><select name="status"><option value="">Semua status</option>
@foreach(['Terbit','Draf','Tinjauan','Revisi','Terjadwal','Arsip'] as $value)<option @selected($filter===$value)>{{$value}}</option> @endforeach</select><button class="btn">Filter</button></form>
@endif
@forelse($page==='ringkasan'?$rows->take(5):$rows as $s)
<section class="panel">
<div class="storyLine"><img src="{{$s->image}}" alt=""><div>
<b>{{$s->channel}} · {{$s->status}}</b>
<h3><a href="/ruang/tulis/{{$s->id}}">{{$s->title}}</a></h3>
<small>{{$s->author}} · {{$s->published_at?$date($s->published_at):$ago($s->updated_at)}}</small></div>
<a class="btn light" href="/ruang/tulis/{{$s->id}}">{{$s->status==='Tinjauan'&&$admin?'Tinjau':'Buka'}} →</a></div>
@if($s->note)<p>Catatan admin — {{$s->note}}</p> @endif
</section>
@empty<div class="empty">Belum ada berita yang sesuai.</div> @endforelse
@elseif($page==='laporan')
@forelse($reports as $r)
<section class="panel"><b>LP-{{$r->id}} · {{$r->status}}</b><h3>{{$r->title}}</h3>
<small>{{$r->name}} · {{$r->location}} · {{$date($r->created_at)}}</small><p>{{$r->body}}</p>
@if($r->image)<a href="{{$r->image}}" target="_blank">Lihat foto laporan ↗</a> @endif
@if($admin)
<form class="actions" method="post" action="/ruang/laporan/{{$r->id}}">@csrf
<select name="status">@foreach(['Diperiksa','Ditugaskan','Selesai','Ditolak'] as $key)<option @selected($key===$r->status)>{{$key}}</option> @endforeach</select>
<select name="assignee"><option value="">Pilih penulis</option>@foreach($team->where('role','redaksi')->where('active',true) as $u)<option value="{{$u->id}}" @selected($u->id===$r->assignee)>{{$u->name}}</option> @endforeach</select>
<button class="btn">Perbarui</button></form>
@endif
<a class="btn light" href="/ruang/tulis?laporan={{$r->id}}">Tulis berita dari laporan</a>
</section>
@empty<div class="empty">Belum ada laporan.</div> @endforelse
@elseif($page==='komentar')
@forelse($comments as $m)
<section class="panel"><b>{{$m->approved?'Tampil':'Menunggu tinjauan'}}</b><h3>{{$m->title}}</h3>
<p>{{$m->name}} — {{$m->body}}</p>
<form class="actions" method="post" action="/ruang/komentar/{{$m->id}}">@csrf
<button class="btn" name="approve" value="{{$m->approved?0:1}}">{{$m->approved?'Sembunyikan':'Setujui'}}</button>
<button class="btn red" name="delete" value="1" data-confirm="Hapus komentar ini?">Hapus</button></form></section>
@empty<div class="empty">Belum ada komentar.</div> @endforelse
@elseif($page==='kanal')
<div class="panel"><h3>Kanal aktif</h3><div class="drawer">@foreach($channels as $c)<a href="/?kanal={{$c->id}}">{{$c->name}}</a> @endforeach</div>
<form class="actions" method="post">@csrf<input name="name" required maxlength="28" placeholder="Nama kanal baru"><button class="btn">Tambah kanal</button></form></div>
@elseif($page==='tim')
@foreach($team as $u)
<div class="panel flex"><div><strong>{{$u->name}}</strong> · {{$u->role}}<br><small>{{$u->active?'Aktif':'Nonaktif'}}</small></div>
@if($u->role==='redaksi')<form method="post">@csrf<button class="btn light" name="id" value="{{$u->id}}" data-confirm="Ubah akses akun ini?">{{$u->active?'Nonaktifkan':'Aktifkan'}}</button></form> @endif</div>
@endforeach
<form class="panel form" method="post">@csrf<h3>Tambah penulis</h3><label>Nama<input name="name" required maxlength="60"></label>
<label>Username<input name="username" autocomplete="off" minlength="8" required></label><label>Kata sandi (minimal 14 karakter)<input type="password" autocomplete="new-password" name="password" minlength="14" maxlength="64" required></label><button class="btn">Buat akun redaksi</button></form>
@elseif($page==='pengaturan')
<form class="panel form" method="post">@csrf<label>Teks di bawah logo<input name="tagline" required maxlength="45" value="{{$tag}}"></label><button class="btn">Simpan perubahan</button></form>
@endif
</main></div>
@endsection
