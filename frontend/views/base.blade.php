<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>@yield('title','Berita terkini') | MediaIntelektual</title>
<link rel="icon" href="/assets/mi.svg?v=2">
<link rel="preload" href="/assets/source.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/app.css"><script src="/assets/app.js" defer></script>
<script src="/assets/carousel.js" defer></script>
</head>
<body id="atas">
@hasSection('private')
 @yield('private')
@else
<header>
 <div class="wrap mast">@include('logo')
 <div class="tools"><span class="today">{{ now()->locale('id')->translatedFormat('l, d F Y') }}</span><a class="btn red" href="/lapor">{{ $icon('megaphone') }} <span>Lapor<span class="wide"> Kejadian</span></span></a><button class="square" data-theme aria-label="Ganti tema">{{ $icon('moon') }}</button></div>
 </div>
 <nav><div class="wrap nav">
 <button data-toggle="kanal" aria-label="Semua kanal">{{ $icon('menu') }}</button>
 <div class="links"><a class="{{request()->fullUrl()===url('/')?'active':''}}" href="/">Terkini</a>
 @foreach($channels->take(6) as $c)
 <a class="{{request()->integer('kanal')===$c->id?'active':''}}" href="/?kanal={{$c->id}}">{{$c->name}}</a>
 @endforeach
 <a class="{{request()->has('indeks') && !request()->integer('kanal') ? 'active' : ''}}" href="/?indeks=1">Indeks</a></div>
 <button data-toggle="cari" aria-label="Cari berita">{{ $icon('search') }}</button>
 <a href="/?simpan=" data-saved aria-label="Berita tersimpan">{{ $icon('bookmark') }}</a>
 </div></nav>
 <div id="kanal" class="wrap drawer" hidden>
 @foreach($channels as $c)<a href="/?kanal={{$c->id}}">{{$c->name}}</a> @endforeach
 <a href="/?indeks=1">Indeks berita</a><a href="/lapor">Laporan warga</a></div>
 <form id="cari" class="wrap search" action="/" @if(!request()->has('q')) hidden @endif>
 {{ $icon('search') }}<input type="search" aria-label="Kata kunci" name="q" value="{{ $q??'' }}" placeholder="Cari berita, topik, atau lokasi…" maxlength="90"><button class="btn">Cari</button></form>
 @php($ticker=DB::table('stories')->where('status','Terbit')->orderByDesc('published_at')->take(4)->get())
 <div class="line"><div class="wrap ticker"><strong>Headline<span class="wide"> Hari Ini</span></strong><div class="strip">
 @foreach($ticker as $news)<a href="/berita/{{$news->id}}"><b>{{$channels->firstWhere('id',$news->channel_id)?->name}}</b>{{$news->title}}</a> @endforeach
 </div></div></div>
 <div class="line"><div class="wrap chips"><b>Topik</b>@foreach(['Makassar','BMKG','Sulawesi','Toraja','Wisata','Sepak Bola','Pendidikan'] as $topic)<a href="/?q={{urlencode($topic)}}">#{{str_replace(' ','',$topic)}}</a> @endforeach</div></div>
</header>
<main class="wrap main">@yield('content')</main>
<footer><div class="wrap">
<div class="footer-grid">
 <div class="footer-brand">@include('logo')<p>Portal berita Makassar dan Sulawesi Selatan.</p></div>
 @include('footer-links')
</div>
<div class="footer-end"><span>© {{now()->year}} MediaIntelektual</span><span>Demo · Berita dan statistik awal merupakan data contoh.</span><a href="#atas">Kembali ke atas <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" aria-hidden="true"><path d="M12 20V4m-7 7 7-7 7 7"/></svg></a></div>
</div></footer>
@endif
</body></html>
