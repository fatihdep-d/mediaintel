<?php

use App\Services\Installation;
use App\Services\PortalStore;
use App\Services\Vault;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;

Artisan::command('mi:install {--sqlite=} {--media=}', function () {
    $result = (new Installation)->run($this->option('sqlite'), $this->option('media'));
    $this->info('Impor selesai. Naskah '.$result['stories'].', tayang '.$result['live'].', foto '.$result['media'].'. Akun awal ada di storage/app/private/initial-accounts.json.');
})->purpose('Pasang portal baru atau impor salinan editorial ke database kosong');

Artisan::command('mi:publish', function () {
    (new PortalStore)->execute(['method' => 'TICK']);
})->purpose('Terbitkan berita terjadwal dan bersihkan data kedaluwarsa');

Artisan::command('mi:backup {--daily}', function () {
    $this->info(DB::transaction(function () {
        PortalStore::lock();

        return Vault::backup($this->option('daily') ? 'daily' : 'manual');
    }));
})->purpose('Cadangkan basis data dengan kunci aplikasi');

Artisan::command('mi:restore {name} {--confirm=}', function () {
    if ($this->option('confirm') !== 'PULIHKAN') {
        throw new RuntimeException('Konfirmasi diperlukan.');
    }
    Installation::schema();
    DB::transaction(function () {
        PortalStore::lock();
        if (DB::table('items')->exists()) {
            throw new RuntimeException('Pemulihan penuh hanya ke database kosong.');
        }
        Vault::restore($this->argument('name'), true);
    });
    $this->info('Pemulihan penuh selesai. Mode publik dinonaktifkan.');
})->purpose('Pemulihan bencana ke database kosong');

Schedule::command('mi:publish')->everyMinute()->withoutOverlapping(5);
Schedule::command('mi:backup --daily')->dailyAt('01:15')->timezone('Asia/Makassar')->withoutOverlapping(90);
