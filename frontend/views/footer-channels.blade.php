@foreach($channels as $channel)
  <a href="/?kanal={{ $channel->id }}">{{ $channel->name }}</a>
@endforeach
