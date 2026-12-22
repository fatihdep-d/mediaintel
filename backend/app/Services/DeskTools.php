<?php

namespace App\Services;

use Illuminate\Database\Capsule\Manager as DB;

trait DeskTools
{
    private function rights(array $person): array
    {
        return array_replace(['submit' => true, 'upload' => true, 'assign' => true], $person['rights'] ?? []);
    }

    private function notifyWriter(int $author, string $text, string $url): void
    {
        $feed = $this->get('alerts', $author, []);
        array_unshift($feed, ['text' => $text, 'url' => $url, 'time' => $this->now, 'read' => false]);
        $this->put('alerts', $author, array_slice($feed, 0, 60));
    }

    private function decision(array $s, string $status): void
    {
        if ($s['author'] === ($this->user['id'] ?? null) && $this->user['role'] === 'admin') {
            return;
        }
        $message = match ($status) {
            'Terbit' => 'Disetujui dan terbit','Terjadwal' => 'Disetujui dan dijadwalkan',
            'Ditolak' => 'Ditolak','Revisi' => 'Perlu revisi','Arsip' => 'Diarsipkan',default => null
        };
        if ($message) {
            $this->notifyWriter($s['author'], $message.' · '.$s['title'].(! empty($s['note']) ? ' — '.$s['note'] : ''), '/ruang/tulis/?id='.$s['id']);
        }
    }

    private function due(string $value): ?int
    {
        if (! $value) {
            return null;
        }
        $dt = \DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $value);
        $this->require($dt && $dt->format('Y-m-d\TH:i') === $value, 'Periksa tanggal dan jam WITA.', 422);

        return $dt->getTimestamp() * 1000;
    }

    private function batch(array $d, string $action): void
    {
        $list = explode(',', $this->text($d, 'selection', 3000, 1));
        $this->require(count($list) <= 100 && in_array($action, ['Arsip', 'Draf', 'Revisi'], true), 'Pilih hingga 100 naskah.', 422);
        $items = [];
        foreach ($list as $pair) {
            $this->require(preg_match('/^(\d+):(\d+)$/D', $pair, $m) === 1, 'Periksa pilihan berita.', 422);
            $s = $this->get('stories', (int) $m[1]);
            $this->require($s && $s['version'] === (int) $m[2] && ! isset($items[$s['id']]), 'Daftar berubah. Muat ulang sebelum melanjutkan.', 409);
            $valid = match ($action) {
                'Draf' => $s['status'] === 'Arsip',
                'Revisi' => $s['status'] === 'Tinjauan',
                'Arsip' => $s['status'] !== 'Arsip'
            };
            $this->require($valid, 'Status tidak sesuai pada berita #'.$s['id'].'. Seluruh pilihan tetap utuh.', 422);
            $items[$s['id']] = $s;
        }
        if ($action === 'Arsip' && $this->config['online']) {
            $this->require((bool) array_diff(array_column($this->all('live'), 'id'), array_keys($items)), 'Sisakan satu berita tayang.', 422);
        }
        foreach ($items as $s) {
            $this->article(['version' => $s['version'], 'note' => $d['note'] ?? ''], $s['id'], $action, 'status');
        }
    }

    private function inUse(string $path): bool
    {
        foreach (['logo', 'favicon'] as $key) {
            if (($this->config[$key] ?? '') === $path) {
                return true;
            }
        }
        foreach ($this->actors as $person) {
            if (($person['avatar'] ?? '') === $path) {
                return true;
            }
        }
        foreach (['stories', 'live'] as $kind) {
            foreach ($this->all($kind) as $s) {
                if (str_contains(json_encode($s, JSON_UNESCAPED_SLASHES), $path)) {
                    return true;
                }
            }
        }

        return false;
    }

    private function manage(string $op, int $id, string $action, array $d): array
    {
        switch ($op) {
            case 'batch':
                $this->batch($d, $action);

                return ['message' => 'Semua berita pilihan diperbarui.'];
            case 'permissions':
                $person = $this->actors[$id] ?? null;
                $this->require($person && $person['role'] === 'redaksi');
                $person['name'] = $this->text($d, 'name', 60, 1);
                $person['bio'] = $this->text($d, 'bio', 250);
                foreach (['submit', 'upload', 'assign'] as $right) {
                    $person['rights'][$right] = isset($d[$right]);
                }
                if (! $person['rights']['assign']) {
                    foreach ($this->all('reports') as $report) {
                        if (($report['assignee'] ?? 0) === $id) {
                            $report['assignee'] = 0;
                            $report['due'] = null;
                            if ($report['status'] === 'Ditugaskan') {
                                $report['status'] = 'Baru';
                            }
                            $this->put('reports', $report['id'], $report);
                        }
                    }
                }
                $this->put('staff', $id, $person);
                DB::table('sessions')->where('actor', $id)->delete();
                $this->log('Akses penulis', $id);
                break;
            case 'asset':
                $m = $this->get('library', $id);
                $this->require((bool) $m, 'Foto tidak tersedia.', 404);
                if ($action === 'remove') {
                    $this->require(! $this->inUse($m['image']), 'Foto dipakai pada artikel, riwayat, profil atau identitas portal.', 409);
                    $this->drop('library', $id);
                    $this->log('Keluarkan foto', $id);
                } else {
                    $m['title'] = $this->text($d, 'title', 190, 1);
                    $m['credit'] = $this->text($d, 'credit', 90);
                    $this->put('library', $id, $m);
                    $this->log('Metadata foto', $id);
                }
                break;
            case 'flash':
                $config = $this->config;
                $sid = (int) ($d['breaking'] ?? 0);
                $this->require(! $sid || $this->get('live', $sid), 'Pilih berita yang sedang tayang.', 422);
                $start = $this->due($this->text($d, 'start', 16));
                $end = $this->due($this->text($d, 'end', 16));
                $this->require(! $sid || ! $end || $end > max($start ?? 0, $this->now), 'Waktu akhir harus sesudah awal dan belum lewat.', 422);
                $config['breaking'] = $sid;
                $config['flash'] = ['label' => $this->text($d, 'label', 35) ?: 'Berita mendesak', 'start' => $start, 'end' => $end];
                $this->put('config', 1, $config);
                $this->log($sid ? 'Atur berita mendesak' : 'Matikan berita mendesak', $sid);
                break;
            case 'snapshot':
                if ($action === 'create') {
                    $this->log('Cadangan manual', 0);

                    return ['snapshot' => 'create', 'message' => 'Cadangan basis data dibuat.'];
                }
                $this->require($action === 'restore');
                $this->limit('restore', 4);
                $this->require($this->text($d, 'confirm', 16) === 'PULIHKAN' && password_verify($this->text($d, 'current', 72), $this->user['password']), 'Periksa kata sandi dan ketik PULIHKAN.', 422);
                $key = $this->text($d, 'copy', 80, 1);
                $this->require(preg_match('/^backup-(?:[1-9]|[12]\d|3[01]|(?:manual|safety)-\d{13})\.sqlite$/D', $key) === 1);
                $this->log('Pemulihan basis data', 0);

                return ['snapshot' => 'restore', 'copy' => $key, 'message' => 'Data dipulihkan. Silakan masuk lagi.', 'cookie' => '', 'target' => '/admin/'];
        }

        return ['message' => 'Perubahan disimpan.'];
    }

    private function analytics(array $items, bool $admin): array
    {
        $count = (int) ($this->input['days'] ?? 7);
        if (! in_array($count, [7, 30, 90], true)) {
            $count = 7;
        }
        $period = $this->input['interval'] ?? 'day';
        $format = match ($period) {
            'month' => 'Y-m','week' => 'o-\WW',default => 'Y-m-d'
        };
        $groups = [];
        $buckets = [];
        for ($i = $count - 1; $i >= 0; $i--) {
            $t = strtotime("-$i days");
            $day = date('Y-m-d', $t);
            $bucket = date($format, $t);
            $groups[$day] = $bucket;
            $buckets[$bucket] ??= ['start' => $day, 'hits' => 0, 'readers' => 0];
            $buckets[$bucket]['end'] = $day;
        }
        $start = array_key_first($groups);
        $articles = [];
        foreach ($items as $item) {
            if ($item['hasLive']) {
                $articles[$item['id']] = ['title' => $item['live']['title'], 'author' => $item['live']['author'], 'channel' => $item['live']['channel'], 'hits' => 0, 'live' => true];
            }
        }
        $rows = DB::table('traffic')->whereIn('story', array_column($items, 'id'))->whereBetween('day', [$start, date('Y-m-d')])->get();
        $indexed = array_column($items, null, 'id');
        foreach ($rows as $r) {
            $s = $indexed[$r->story];
            $articles[$r->story] ??= ['title' => $s['title'], 'author' => $s['author'], 'channel' => $s['channel'], 'hits' => 0, 'live' => false];
            $articles[$r->story]['hits'] += $r->hits;
            $buckets[$groups[$r->day]]['hits'] += $r->hits;
        }
        $total = null;
        if ($admin) {
            $query = DB::table('visitors')->whereBetween('day', [$start, date('Y-m-d')]);
            $total = (clone $query)->distinct()->count('visitor');
            $column = match ($period) {
                'week' => "date(day,'-6 days','weekday 1')",'month' => 'substr(day,1,7)',default => 'day'
            };
            foreach ($query->selectRaw('min(day) AS stamp, count(distinct visitor) AS n')->groupByRaw($column)->get() as $v) {
                $buckets[$groups[$v->stamp]]['readers'] = $v->n;
            }
        }

        return ['days' => $count, 'readers' => $total, 'timeline' => array_values($buckets), 'articles' => array_values($articles)];
    }
}
