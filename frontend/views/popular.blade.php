<div class="rail"><aside class="popular"><h2>{{isset($story)?'Berita Terkait':'Terpopuler'}}</h2>
@foreach($popular as $i=>$s)<a href="/berita/{{$s->id}}"><strong>{{$i+1}}</strong><div><h3>{{$s->title}}</h3><small>{{$s->channel}}</small></div></a> @endforeach</aside>
<aside class="ad-slot ad-rail" data-ad-slot="sidebar" aria-label="Iklan"><span>Iklan</span></aside></div>
