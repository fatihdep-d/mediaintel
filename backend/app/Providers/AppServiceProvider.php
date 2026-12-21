<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        \Illuminate\Support\Facades\View::composer(['index','article','report','login','desk','edit'],function($view){
            $icon=fn($key)=>new \Illuminate\Support\HtmlString(file_get_contents(base_path('../frontend/icons/'.$key.'.svg')));
            $channels=\Illuminate\Support\Facades\DB::table('channels')->get();
            $tag=\Illuminate\Support\Facades\DB::table('settings')->where('name','tagline')->value('value');
            $date=fn($v)=>\Carbon\Carbon::parse($v)->locale('id')->translatedFormat('d M Y, H.i').' WITA';
            $ago=fn($v)=>\Carbon\Carbon::parse($v)->locale('id')->diffForHumans();
            $view->with(compact('icon','channels','tag','date','ago'));
        });
    }
}
