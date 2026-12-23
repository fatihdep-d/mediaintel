<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use PDO;
use RuntimeException;

final class Installation
{
    public static function schema(): void
    {
        if (! in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            throw new RuntimeException('Gunakan MySQL atau MariaDB.');
        }
        if (! config('app.key')) {
            throw new RuntimeException('Jalankan php artisan key:generate dahulu.');
        }
        DB::unprepared(file_get_contents(database_path('mediaintel.sql')));
    }

    public function run(?string $source, ?string $media): array
    {
        self::schema();
        $disk = Storage::disk('local');
        $written = [];
        try {
            return DB::transaction(function () use ($source, $media, $disk, &$written) {
                PortalStore::lock();
                if (DB::table('items')->exists() || $disk->exists('initial-accounts.json')) {
                    throw new RuntimeException('Gunakan basis data kosong dan direktori privat baru.');
                }
                $accounts = [];
                $images = [];
                $counts = ['stories' => 0, 'live' => 0, 'media' => 0];
                $rows = $source ? $this->sqlite($source) : $this->blank();
                $found = [];
                $maxId = 1000;
                foreach ($rows as [$kind,$id,$payload]) {
                    if ($kind === 'sequence') {
                        $maxId = max($maxId, $payload[0]);

                        continue;
                    }
                    if ($kind === 'schema') {
                        continue;
                    }
                    if (! in_array($kind, ['staff', 'stories', 'live', 'channels', 'config', 'comments', 'library', 'alerts', 'reports', 'log'], true)) {
                        throw new RuntimeException('Jenis data tidak dikenali.');
                    }
                    if (! empty($payload['sample'])) {
                        throw new RuntimeException('Hapus data contoh dari salinan sumber.');
                    }
                    $found[$kind] = true;
                    if ($kind === 'staff') {
                        $pass = bin2hex(random_bytes(18));
                        $accounts[$payload['login']] = $pass;
                        $payload['password'] = password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]);
                        $payload['secured'] = false;
                        unset($payload['otp'],$payload['lastOtp'],$payload['pending'],$payload['recovery']);
                    }
                    if ($kind === 'config') {
                        $payload['online'] = false;
                    }
                    $maxId = max($maxId, $id);
                    $json = json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
                    preg_match_all('~/media/([a-f0-9]{48}\.jpg)~', $json, $refs);
                    foreach ($refs[1] as $file) {
                        $images[$file] = true;
                    }
                    DB::table('items')->insert(['kind' => $kind, 'id' => $id, 'payload' => $json]);
                    if (isset($counts[$kind])) {
                        $counts[$kind]++;
                    }
                }
                if (! isset($found['channels'],$found['config'],$found['staff'])) {
                    throw new RuntimeException('Sumber tidak lengkap.');
                }
                DB::table('items')->insert(['kind' => 'sequence', 'id' => 1, 'payload' => json_encode([$maxId])]);
                foreach (array_keys($images) as $file) {
                    $path = $media ? rtrim($media, '/\\').'/'.$file : '';
                    if (! is_file($path) || is_link($path) || (@getimagesize($path)[2] ?? 0) !== IMAGETYPE_JPEG) {
                        throw new RuntimeException('Berkas JPEG tidak ditemukan atau rusak.');
                    }
                    $dst = 'media/'.$file;
                    if ($disk->exists($dst)) {
                        throw new RuntimeException('Berkas tujuan sudah ada.');
                    }
                    $bytes = file_get_contents($path);
                    if (! $disk->put($dst, $bytes)) {
                        throw new RuntimeException('Gagal menulis media.');
                    }
                    $written[] = $dst;
                    if (hash_file('sha256', $disk->path($dst)) !== hash('sha256', $bytes)) {
                        throw new RuntimeException('Salinan media tidak cocok.');
                    }
                    $counts['media']++;
                }
                foreach (['stories', 'live'] as $kind) {
                    if ($counts[$kind] !== DB::table('items')->where('kind', $kind)->count()) {
                        throw new RuntimeException('Jumlah berita tidak cocok.');
                    }
                }
                if (! $disk->put('initial-accounts.json', json_encode($accounts, JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR))) {
                    throw new RuntimeException('Tidak dapat membuat akses awal.');
                }
                $written[] = 'initial-accounts.json';

                return $counts;
            });
        } catch (\Throwable $e) {
            foreach ($written as $file) {
                $disk->delete($file);
            }
            throw $e;
        }
    }

    private function blank(): \Generator
    {
        foreach (['admin', 'redaksi'] as $i => $role) {
            yield ['staff', $i + 1, ['id' => $i + 1, 'role' => $role, 'login' => $role, 'name' => ucfirst($role).' MediaIntelektual', 'active' => true, 'avatar' => '', 'bio' => '']];
        }
        yield ['channels', 1, ['Daerah', 'Nasional', 'Ekobis', 'Hukum', 'Sulawesi', 'Olahraga', 'Pendidikan', 'Politik', 'Cek Fakta']];
        yield ['config', 1, ['tag' => 'Portal Berita Indonesia', 'online' => false, 'contact' => '', 'partner' => '', 'ga' => '', 'publisher' => '', 'breaking' => 0, 'social' => [], 'ads' => []]];
    }

    private function sqlite(string $file): \Generator
    {
        if (! is_file($file)) {
            throw new RuntimeException('Salinan SQLite tidak tersedia.');
        }
        $db = new PDO('sqlite:'.realpath($file), null, null, [PDO::SQLITE_ATTR_OPEN_FLAGS => PDO::SQLITE_OPEN_READONLY]);
        $db->exec('PRAGMA query_only=ON');
        if ($db->query('PRAGMA integrity_check')->fetchColumn() !== 'ok') {
            throw new RuntimeException('SQLite tidak utuh.');
        }
        foreach ($db->query('SELECT kind,id,payload FROM items') as $row) {
            yield [$row['kind'], (int) $row['id'], json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR)];
        }
        foreach (['traffic' => 'story,day,hits', 'visitors' => 'day,visitor'] as $table => $columns) {
            if (! $db->query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='$table'")->fetchColumn()) {
                continue;
            }
            foreach ($db->query("SELECT $columns FROM $table", PDO::FETCH_ASSOC) as $record) {
                DB::table($table)->insert($record);
            }
        }
    }
}
