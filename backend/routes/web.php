<?php
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Portal;
use App\Http\Controllers\Desk;
use App\Http\Middleware\Staff;

Route::get('/',[Portal::class,'index']);
Route::get('/berita/{id}',[Portal::class,'article'])->whereNumber('id');
Route::get('/foto/{file}',[Portal::class,'photo'])->where('file','[a-f0-9]{40}\.(jpg|png|webp)');
Route::view('/lapor','report');
Route::post('/lapor',[Portal::class,'report'])->middleware('throttle:6,1');
Route::post('/komentar/{id}',[Portal::class,'comment'])->middleware('throttle:10,1');
Route::match(['get','post'],'/akses/{code}',[Desk::class,'login'])->where('code','[a-f0-9]{40}')->middleware('throttle:18,1');
Route::prefix('ruang')->middleware(Staff::class)->group(function(){
 Route::get('/',[Desk::class,'home']);
 Route::get('/tulis/{id?}',[Desk::class,'edit']);
 Route::post('/simpan/{id?}',[Desk::class,'save']);
 Route::post('/berita/{id}',[Desk::class,'status']);
 Route::post('/laporan/{id}',[Desk::class,'assign']);
 Route::post('/komentar/{id}',[Desk::class,'moderate']);
 Route::post('/kanal',[Desk::class,'channel']);
 Route::post('/tim',[Desk::class,'team']);
 Route::post('/pengaturan',[Desk::class,'settings']);
 Route::post('/keluar',[Desk::class,'logout']);
 Route::get('/{page}',[Desk::class,'home']);
});
