@extends('base')
@section('content')
@if($home && $lead->count())
<div class="columns hero">
 <section class="slides" aria-label="Berita utama">
 @foreach($lead as $i=>$s)
 <a class="slide" href="/berita/{{$s->id}}" @if($i) hidden @endif>
 <img src="{{$s->image}}" alt=""><div class="heroText">
 <span class="badge">{{$s->channel}}</span><h1>{{$s->title}}</h1>
 <span class="meta">{{$icon('clock-3')}} {{$ago($s->published_at)}} <i>·</i> {{$s->author}}</span>
 </div></a>
 @endforeach
 <div class="dots">@foreach($lead as $i=>$s)<button data-slide="{{$i}}" aria-label="Berita utama {{$i+1}}" class="{{$i===0?'on':''}}"></button> @endforeach</div>
 </section>
 <aside class="picks"><h2>Sorotan Redaksi</h2>
 @foreach($lead->skip(1) as $s)
 <a class="pick" href="/berita/{{$s->id}}"><img src="{{$s->image}}" alt=""><div><b>{{$s->channel}}</b><h3>{{$s->title}}</h3><small>{{$ago($s->published_at)}}</small></div></a>
 @endforeach
 </aside>
</div>
<aside class="ad-slot ad-banner" data-ad-slot="home-banner" aria-label="Iklan"><span>Iklan</span></aside>
@endif
@php($heading=$saved?'Berita tersimpan':($kanal?($channels->firstWhere('id',$kanal)?->name??'Kanal'):($home?'Berita Terkini':(request()->has('q')?($q===''?'Pencarian':'Hasil pencarian “'.$q.'”'):'Indeks berita'))))
@if(!$home)<div class="crumb"><a href="/">Beranda</a> / {{$heading}}</div> @endif
<div class="columns">
<section>
@if($home)<h2>{{$heading}}</h2>
@else
<h1>{{$heading}}</h1><div class="flex"><span>{{$items->total()}} berita</span>
@if(!$saved)<form class="tools" action="/">
@if(request()->has('q'))<input type="hidden" name="q" value="{{$q}}"> @else <input type="hidden" name="indeks" value="1"> @endif
<select name="kanal" aria-label="Filter kanal"><option value="">Semua kanal</option>@foreach($channels as $c)<option value="{{$c->id}}" @selected($kanal===$c->id)>{{$c->name}}</option> @endforeach</select><button class="btn">Terapkan</button></form> @endif
</div>
@endif
@forelse($items as $s)
<article class="row">
<a href="/berita/{{$s->id}}"><img loading="lazy" src="{{$s->image}}" alt=""></a>
<div><b>{{$s->channel}}</b><h3><a href="/berita/{{$s->id}}">{{$s->title}}</a></h3><p>{{Str::limit($s->body,114)}}</p><small>{{$date($s->published_at)}}</small></div>
<button class="save" data-save="{{$s->id}}" aria-label="Simpan berita">{{$icon('bookmark')}}</button>
</article>
@empty
<div class="empty">{{$icon($saved?'bookmark':'search')}}<h3>{{$saved?'Belum ada berita tersimpan':'Berita tidak ditemukan'}}</h3><p>{{$saved?'Pilih ikon penanda pada berita untuk menyimpannya di browser ini.':'Coba kata kunci yang lebih singkat.'}}</p>
@if($saved)<a class="btn" href="/">Jelajahi berita</a> @else <button class="btn" data-again>Cari lagi</button> @endif</div>
@endforelse
<div class="flex pages">
@if($items->previousPageUrl())<a href="{{$items->previousPageUrl()}}">← Sebelumnya</a> @endif
@if($items->hasMorePages())<a class="btn" href="{{$home?'/?indeks=1':$items->nextPageUrl()}}">{{$home?'Lihat semua berita':'Selanjutnya'}} {{$icon('arrow-right')}}</a> @endif
</div>
</section>
@include('popular')
</div>
@endsection
