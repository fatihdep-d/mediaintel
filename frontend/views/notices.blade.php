@if(session('ok'))<p role="status" class="notice">{{$icon('circle-check')}} {{session('ok')}}</p> @endif
@if($errors->any()||isset($warning))<div class="notice bad" role="alert">{{ $warning??$errors->first() }}</div> @endif
