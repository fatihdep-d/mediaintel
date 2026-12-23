<?php

namespace App\Services;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

final class Vault
{
    private const EDITORIAL = ['stories', 'live', 'channels', 'config', 'comments', 'reports', 'library', 'alerts'];

    private const TABLES = ['items', 'traffic', 'visitors'];

    public static function validName(string $key): bool
    {
        return preg_match('/^backup-(manual|safety|daily)-[0-9]{13}\.enc$/D', $key) === 1;
    }

    public static function listing(): array
    {
        $names = array_map('basename', Storage::disk('local')->files('backups'));
        $keys = array_values(array_filter($names, self::validName(...)));
        usort($keys, fn ($a, $b) => strcmp(substr($b, -17), substr($a, -17)));

        return $keys;
    }

    public static function backup(string $kind): string
    {
        $disk = Storage::disk('local');
        $key = 'backup-'.$kind.'-'.(int) floor(microtime(true) * 1000).'.enc';
        $data = ['format' => 1];
        foreach (self::TABLES as $table) {
            $data[$table] = DB::table($table)->get()->all();
        }
        $bytes = Crypt::encryptString(gzencode(json_encode($data, JSON_THROW_ON_ERROR), 5));
        $tmp = 'backups/'.$key.'.partial';
        if (! $disk->put($tmp, $bytes) || $disk->size($tmp) !== strlen($bytes) || ! $disk->move($tmp, 'backups/'.$key)) {
            throw new RuntimeException('Gagal menyimpan cadangan.');
        }
        if ($kind === 'daily') {
            $daily = array_filter(self::listing(), fn ($name) => str_starts_with($name, 'backup-daily-'));
            foreach (array_slice($daily, 31) as $name) {
                $disk->delete('backups/'.$name);
            }
        }

        return $key;
    }

    // A web restore never replaces identities, credentials, access rules or the audit trail.
    public static function restore(string $key, bool $full = false): void
    {
        if (! self::validName($key)) {
            throw new RuntimeException('Nama cadangan tidak valid.');
        }
        $bytes = Storage::disk('local')->get('backups/'.$key);
        if (! $bytes) {
            throw new RuntimeException('Cadangan tidak ditemukan.');
        }
        $data = json_decode(gzdecode(Crypt::decryptString($bytes)), true, 512, JSON_THROW_ON_ERROR);
        if (($data['format'] ?? null) !== 1 || ! isset($data['items'],$data['traffic'],$data['visitors'])) {
            throw new RuntimeException('Format cadangan tidak sesuai.');
        }
        $seq = 0;
        $staff = [];
        foreach (DB::table('items')->whereIn('kind', ['sequence', 'staff'])->get() as $row) {
            $payload = json_decode($row->payload, true);
            if ($row->kind === 'sequence') {
                $seq = $payload[0];
            } else {
                $staff[$row->id] = $payload;
            }
        }
        $rows = [];
        foreach ($data['items'] as $row) {
            $kind = $row['kind'];
            if ($kind === 'sequence') {
                $seq = max($seq, json_decode($row['payload'], true)[0]);
            }
            if (! $full && ! in_array($kind, self::EDITORIAL, true)) {
                continue;
            }
            $payload = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
            if ($kind === 'stories') {
                $payload['version'] += time();
            }
            if ($kind === 'config' && $full) {
                $payload['online'] = false;
            }
            if (! $full && $kind === 'reports' && ! empty($payload['assignee'])) {
                $user = $staff[$payload['assignee']] ?? [];
                if (empty($user['active']) || ! ($user['rights']['assign'] ?? true)) {
                    $payload['assignee'] = 0;
                    $payload['due'] = null;
                    if ($payload['status'] === 'Ditugaskan') {
                        $payload['status'] = 'Baru';
                    }
                }
            }
            $row['payload'] = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
            $rows[] = $row;
        }
        if (array_diff(['channels', 'config'], array_column($rows, 'kind'))) {
            throw new RuntimeException('Cadangan tidak lengkap.');
        }
        if (DB::table('items')->exists()) {
            self::backup('safety');
        }
        $items = DB::table('items');
        if (! $full) {
            $items->whereIn('kind', self::EDITORIAL);
        }
        $items->delete();
        foreach (array_chunk($rows, 50) as $chunk) {
            DB::table('items')->insert($chunk);
        }
        DB::table('items')->updateOrInsert(['kind' => 'sequence', 'id' => 1], ['payload' => json_encode([$seq])]);
        foreach (['traffic', 'visitors'] as $table) {
            DB::table($table)->delete();
            foreach (array_chunk($data[$table], 250) as $chunk) {
                DB::table($table)->insert($chunk);
            }
        }
        DB::table('sessions')->delete();
    }
}
