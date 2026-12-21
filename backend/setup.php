<?php
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
if(PHP_SAPI!=='cli') exit;
chdir(__DIR__);
if(!file_exists('vendor/autoload.php')){
    fwrite(STDERR,"Jalankan composer install --no-dev di backend.\n");
    exit(1);
}
if(!file_exists('.env')){
    fwrite(STDERR,"File backend/.env tidak ada. Siapkan koneksi MariaDB sesuai .env.example dan buat APP_KEY.\n");
    exit(1);
}
require 'vendor/autoload.php';
$app=require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if(Artisan::call('migrate',['--force'=>true])){echo Artisan::output();exit(1);}
if(!DB::table('users')->exists()){
    $file=dirname(__DIR__,2).'/AKSES-LOKAL.txt';
    if(file_exists($file)){fwrite(STDERR,"AKSES-LOKAL.txt sudah ada. Pindahkan file lama sebelum membuat akun baru.\n");exit(1);}
    $token=bin2hex(random_bytes(20));
    $note="MEDIAINTELEKTUAL   /   Akun lokal pribadi\r\n\r\nBuka http://127.0.0.1:5173/akses/$token\r\nKode akses: $token\r\n";
    DB::transaction(function()use($file,$token,&$note){
        foreach(['admin'=>'Alya Putri','redaksi'=>'Dimas Akbar'] as $role=>$name){
            $user=bin2hex(random_bytes(12));
            $pass='T9!'.rtrim(strtr(base64_encode(random_bytes(24)),'+/','-_'),'=').'z';
            DB::table('users')->insert(['name'=>$name,'role'=>$role,'username'=>$user,'email'=>"$role@mediaintel.test",'password'=>Hash::make($pass),'created_at'=>now(),'updated_at'=>now()]);
            $note.="\r\n".strtoupper($role)."\r\nUsername: $user\r\nPassword: $pass\r\n";
        }
        DB::table('settings')->insert(['name'=>'access','value'=>hash('sha256',$token)]);
        $note.="\r\nJangan bagikan file ini. Simpan ke pengelola kata sandi lalu hapus salinan teks bila sudah aman.\r\n";
        if(file_put_contents($file,$note,LOCK_EX)===false)throw new RuntimeException('Gagal menyimpan akses lokal.');
    });
    echo "Akun baru tersimpan di AKSES-LOKAL.txt di samping folder mediaintel.\n";
}
if(!DB::table('settings')->where('name','seed')->exists())DB::transaction(fn()=>(new Database\Seeders\DatabaseSeeder)->run());

