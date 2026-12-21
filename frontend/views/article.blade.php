@extends('base')
@section('title',$story->title)
@section('content')
<div class="crumb"><a href="/">Beranda</a> / <a href="/?kanal={{$story->channel_id}}">{{$story->channel}}</a></div>
<div class="columns"><article class="article">
<b>{{$story->channel}}</b><h1>{{$story->title}}</h1><p>{{$story->author}} &nbsp; · &nbsp; {{$date($story->published_at)}}</p>
<div class="actions">
<button data-size="-1">A−</button><button data-size="1">A+</button><button data-font>Serif</button>
<button data-focus>{{$icon('focus')}} <span>Fokus</span></button>
<button data-save="{{$story->id}}" aria-label="Simpan berita">{{$icon('bookmark')}} Simpan</button>
<button data-share>{{$icon('share-2')}} Bagikan</button></div>
<img class="cover" src="{{$story->image}}" alt=""><small>Ilustrasi · MediaIntelektual</small>
<div class="copy">@foreach(preg_split('/\R\R+/',$story->body) as $paragraph)<p>{{$paragraph}}</p> @endforeach</div>
<div id="komentar"><h2>Komentar ({{$comments->count()}})</h2>
@include('notices')
@foreach($comments as $c)<p><strong>{{$c->name}}</strong><br>{{$c->body}}</p> @endforeach
<form class="form" method="post" action="/komentar/{{$story->id}}">@csrf
<label>Nama<input name="name" maxlength="60" required value="{{old('name')}}"></label>
<label>Tanggapan<textarea name="body" minlength="3" maxlength="1000" required>{{old('body')}}</textarea></label>
<button class="btn">{{$icon('send')}} Kirim komentar</button></form></div>
</article>@include('popular')</div>
@endsection
