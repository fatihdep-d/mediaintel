<?php

use App\Http\Controllers\Publication;
use Illuminate\Support\Facades\Route;

Route::match(['get', 'post'], '/{page?}', Publication::class)->where('page', '.*');
