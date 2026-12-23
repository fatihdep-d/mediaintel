<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (! $this->app->runningInConsole()) {
            $this->app->usePublicPath(dirname($_SERVER['SCRIPT_FILENAME']));
        }
    }
}
