<?php
namespace App\Http\Middleware;
class Staff {
 public function handle($request,\Closure $next) {
   abort_unless($request->user()?->active,404);
   return $next($request);
 }
}
