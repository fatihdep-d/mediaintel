<?php

namespace App\Services;

use Illuminate\Database\Capsule\Manager as DB;
use Illuminate\Support\Str;
use PragmaRX\Google2FA\Google2FA;
use RuntimeException;

class Edition
{
    use DeskTools, StaffSecurity;

    private array $actors;

    private array $config;

    private array $channels;

    private array $photos;

    private ?array $user = null;

    private int $now;

    private string $session;

    private array $input;

    public bool $changed = false;

    public array $media = [];

    private function require(bool $condition, string $message = 'Akses ditolak.', int $code = 403): void
    {
        if (! $condition) {
            throw new RuntimeException($message, $code);
        }
    }

    private function get(string $collection, $id, $fallback = null)
    {
        $value = DB::table('items')->where(['kind' => $collection, 'id' => $id])->value('payload');

        return $value === null ? $fallback : json_decode($value, true, 512, JSON_THROW_ON_ERROR);
    }

    private function all(string $collection): array
    {
        return DB::table('items')->where('kind', $collection)->orderByDesc('id')->pluck('payload')
            ->map(fn ($row) => json_decode($row, true, 512, JSON_THROW_ON_ERROR))->all();
    }

    private function put(string $collection, int $id, array $data): void
    {
        DB::table('items')->updateOrInsert(['kind' => $collection, 'id' => $id], ['payload' => json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES)]);
        $this->changed = true;
    }

    private function drop(string $collection, int $id): void
    {
        DB::table('items')->where(['kind' => $collection, 'id' => $id])->delete();
        $this->changed = true;
    }

    private function nextId(): int
    {
        $id = $this->get('sequence', 1, [1000])[0] + 1;
        $this->put('sequence', 1, [$id]);

        return $id;
    }

    public function __construct(array $input)
    {
        $this->input = $input;
        $this->now = (int) floor(microtime(true) * 1000);
        $this->photos = json_decode(file_get_contents('runtime-files/photo.json'), true);
        if (! DB::schema()->hasTable('items')) {
            $first = $input['initial'] ?? [];
            $this->require(isset($first['admin'],$first['redaksi']), 'Basis data belum diinisialisasi.', 503);
            DB::statement('CREATE TABLE items (kind TEXT,id INTEGER,payload TEXT,PRIMARY KEY(kind,id))');
            DB::statement('CREATE TABLE sessions (token TEXT PRIMARY KEY,actor INTEGER,expires INTEGER,created INTEGER)');
            DB::statement('CREATE TABLE limits (bucket TEXT PRIMARY KEY,hits INTEGER,expires INTEGER)');
            DB::statement('CREATE TABLE traffic (story INTEGER,day TEXT,hits INTEGER,PRIMARY KEY(story,day))');
            foreach (['admin', 'redaksi'] as $i => $role) {
                $this->put('staff', $i + 1, ['id' => $i + 1, 'role' => $role, 'login' => $role, 'name' => ucfirst($role).' MediaIntelektual', 'password' => $first[$role], 'active' => true, 'bio' => '', 'avatar' => '']);
            }
            $this->put('config', 1, ['tag' => 'Portal Berita Indonesia', 'online' => false, 'contact' => '', 'partner' => '', 'ga' => '', 'publisher' => '', 'breaking' => 0, 'social' => [], 'ads' => []]);
            $this->put('channels', 1, ['Daerah', 'Nasional', 'Ekobis', 'Hukum', 'Sulawesi', 'Olahraga', 'Pendidikan', 'Politik', 'Cek Fakta']);
        }
        $this->migrateSessions();
        DB::statement('CREATE TABLE IF NOT EXISTS visitors(day TEXT, visitor TEXT, PRIMARY KEY(day,visitor)) WITHOUT ROWID');
        $this->config = $this->get('config', 1);
        $this->channels = $this->get('channels', 1);
        $this->actors = array_column($this->all('staff'), null, 'id');
        $this->session = hash('sha256', $input['cookie'] ?? '');
        $id = DB::table('sessions')->where('token', $this->session)->where('expires', '>', time())->value('actor');
        if ($id && ($this->actors[$id]['active'] ?? false)) {
            $this->user = $this->actors[$id];
        }
        foreach ($this->all('stories') as $s) {
            if ($s['status'] === 'Terjadwal' && $s['time'] <= $this->now) {
                $s['time'] = $this->get('live', $s['id'])['time'] ?? $s['time'];
                $s['updated'] = $this->now;
                $s['status'] = 'Terbit';
                $s['version']++;
                $this->put('stories', $s['id'], $s);
                $this->put('live', $s['id'], $this->publicStory($s));
                $this->decision($s, 'Terbit');
                $this->log('Terbit otomatis', $s['id']);
            }
        }
    }

    private function log(string $event, int $object): void
    {
        $this->put('log', $this->nextId(), ['event' => $event, 'object' => $object, 'by' => $this->user['name'] ?? 'Sistem', 'time' => $this->now]);
        DB::statement("DELETE FROM items WHERE kind='log' AND id NOT IN (SELECT id FROM items WHERE kind='log' ORDER BY id DESC LIMIT 500)");
    }

    private function limit(string $scope, int $max): void
    {
        $bucket = hash('sha256', $scope.'-'.$this->input['ip']);
        DB::table('limits')->where('expires', '<=', time())->delete();
        $this->require(DB::table('limits')->where('bucket', $bucket)->value('hits') < $max, 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.', 429);
        DB::statement('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1', [$bucket, time() + 600]);
        $this->changed = true;
    }

    private function text(array $data, string $name, int $max, int $min = 0): string
    {
        $v = $data[$name] ?? '';
        $this->require(is_string($v) && mb_check_encoding($v, 'UTF-8') && mb_strlen(trim($v)) >= $min && mb_strlen($v) <= $max, 'Periksa kolom '.$name.'.', 422);

        return trim($v);
    }

    private function password(array $d): string
    {
        $pass = $this->text($d, 'password', 72, 12);
        $this->require(strlen($pass) <= 72 && ! str_contains($pass, "\0"), 'Kata sandi maksimal 72 byte.', 422);

        return password_hash($pass, PASSWORD_BCRYPT, ['cost' => 12]);
    }

    private function otp(array &$member, array $d): void
    {
        if (empty($member['otp'])) {
            return;
        }
        $stamp = (new Google2FA)->verifyKeyNewer($member['otp'], $this->text($d, 'code', 6), $member['lastOtp'] ?? 0, 1);
        $this->require((bool) $stamp, 'Masukkan kode autentikasi yang masih berlaku.', 401);
        $member['lastOtp'] = $stamp;
        $stored = $this->actors[$member['id']];
        if (! empty($stored['otp'])) {
            $stored['lastOtp'] = $stamp;
            $this->put('staff', $member['id'], $stored);
        }
    }

    private function login(array $d): array
    {
        $this->limit('login', 8);
        $name = strtolower($this->text($d, 'login', 60, 1));
        $member = collect($this->actors)->first(fn ($u) => $u['login'] === $name);
        $ok = password_verify($this->text($d, 'password', 72), $member['password'] ?? $this->actors[1]['password']);
        $this->require($member && $member['active'] && $ok && $member['role'] === ($d['role'] ?? ''), 'Periksa akun, peran dan kata sandi.', 401);
        $this->otp($member, $d);
        DB::table('sessions')->where('expires', '<=', time())->orWhere('token', $this->session)->delete();
        $token = $this->newSession($member);
        $this->user = $member;
        $this->log('Masuk', $member['id']);

        return ['cookie' => $token, 'target' => $this->enrolled($member) ? '/ruang/' : '/ruang/akun/'];
    }

    private function publicStory(array $s): array
    {
        return array_diff_key($s, array_flip(['versions', 'note', 'thread', 'version', 'lock']));
    }

    private function saveImage(array $d, string $previous = '', bool $public = false): string
    {
        $src = $d['image'] ?? '';
        if (! $src) {
            return $previous;
        }
        $this->require(is_string($src), 'Periksa foto.', 422);
        if ($public && preg_match('~^/assets/([a-z0-9_-]+)\.jpg$~D', $src, $m) && isset($this->photos[$m[1]])) {
            return $src;
        }
        if ($public && ($src === $previous || in_array($src, array_column($this->all('library'), 'image'), true))) {
            return $src;
        }
        $this->require(! $public || $this->user['role'] === 'admin' || $this->rights($this->user)['upload'], 'Akun ini tidak memiliki izin unggah.', 403);
        $this->require(str_starts_with($src, 'data:image/jpeg;base64,') && strlen($src) < 1800000, 'Pilih JPEG yang lebih kecil.', 422);
        $bytes = base64_decode(substr($src, 23), true);
        $info = $bytes ? @getimagesizefromstring($bytes) : false;
        $this->require($info && $info[2] === IMAGETYPE_JPEG && max($info[0], $info[1]) <= 1600, 'Gambar tidak valid atau terlalu besar.', 422);
        $img = @imagecreatefromstring($bytes);
        $this->require((bool) $img, 'Gambar tidak dapat dibaca.', 422);
        ob_start();
        imagejpeg($img, null, 84);
        $clean = ob_get_clean();
        $ref = bin2hex(random_bytes(24)).'.jpg';
        $this->media[$ref] = base64_encode($clean);
        $url = '/media/'.$ref;
        if ($public) {
            $id = $this->nextId();
            $this->put('library', $id, ['id' => $id, 'owner' => $this->user['id'], 'image' => $url, 'title' => $this->text($d, 'caption', 160) ?: $this->text($d, 'title', 190), 'credit' => $this->text($d, 'credit', 90), 'time' => $this->now]);
        }

        return $url;
    }

    private function article(array $d, int $id, string $action, string $op): array
    {
        $admin = $this->user['role'] === 'admin';
        $s = $id ? $this->get('stories', $id) : ['author' => $this->user['id'], 'version' => 0, 'status' => 'Draf', 'views' => 0, 'versions' => [], 'note' => '', 'thread' => []];
        $this->require($s && ($admin || $s['author'] === $this->user['id']));
        $this->require($s['version'] === (int) ($d['version'] ?? 0), 'Naskah sudah berubah. Cadangan lokal tetap tersedia. Muat ulang untuk meninjau versi terbaru.', 409);
        $live = $id ? $this->get('live', $id) : null;
        $changed = 'Perubahan disimpan.';
        if ($op === 'thread') {
            $this->require($id > 0);
            $s['thread'][] = ['by' => $this->user['name'], 'text' => $this->text($d, 'message', 800, 1), 'time' => $this->now];
            $s['thread'] = array_slice($s['thread'], -50);
            $this->put('stories', $id, $s);
            $this->log('Pesan redaksi', $id);

            return ['message' => 'Catatan terkirim.', 'target' => '/ruang/tulis/?id='.$id];
        }
        if ($op === 'status') {
            $this->require($admin && $id);
            $allowed = match ($s['status']) {
                'Arsip' => ['Hapus', 'Draf'],'Tinjauan' => ['Arsip', 'Revisi', 'Ditolak'],default => ['Arsip']
            };
            $this->require(in_array($action, $allowed, true));
            if ($action === 'Hapus') {
                foreach (['comments', 'reports'] as $kind) {
                    foreach ($this->all($kind) as $c) {
                        if (($c['story'] ?? null) === $id) {
                            $this->drop($kind, $c['id']);
                        }
                    }
                }
                $this->drop('stories', $id);
                $this->drop('live', $id);
                $this->log('Hapus berita', $id);

                return ['target' => '/ruang/berita', 'message' => 'Berita dihapus.'];
            }
            if ($action === 'Arsip') {
                $this->require(! $live || ! $this->config['online'] || count($this->all('live')) > 1, 'Terbitkan berita lain atau tutup mode publik terlebih dahulu.', 422);
                $this->drop('live', $id);
                if (($this->config['breaking'] ?? 0) === $id) {
                    $this->config['breaking'] = 0;
                    $this->put('config', 1, $this->config);
                }
            }
            if ($action === 'Ditolak') {
                $this->require(trim($d['note'] ?? '') !== '', 'Tuliskan alasan penolakan.', 422);
            }
            $s['note'] = $this->text($d, 'note', 600);
            $s['time'] = null;
        } else {
            $this->require($admin ? ($s['status'] !== 'Arsip' && in_array($action, ['Terbit', 'Terjadwal', 'Draf'], true)) : (in_array($s['status'], ['Draf', 'Revisi', 'Ditolak', 'Terbit'], true) && in_array($action, ['Draf', 'Tinjauan'], true) && ($action === 'Draf' || $this->rights($this->user)['submit'])));
            if ($id) {
                array_unshift($s['versions'], ['time' => $s['updated'], 'status' => $s['status'], 'by' => $s['editor'], 'note' => $s['note'], 'values' => array_intersect_key($s, array_flip(['title', 'headline', 'summary', 'body', 'channel', 'slug', 'seo', 'source']))]);
                $s['versions'] = array_slice($s['versions'], 0, 8);
            }
            $s['title'] = $this->text($d, 'title', 190, 1);
            $s['body'] = $this->text($d, 'body', 40000, $action === 'Draf' ? 1 : 30);
            foreach (['summary' => 320, 'headline' => 76, 'caption' => 160, 'credit' => 90, 'source' => 200, 'seo' => 160] as $k => $len) {
                $s[$k] = $this->text($d, $k, $len);
            }
            $s['channel'] = (int) ($d['channel'] ?? 0);
            $this->require(isset($this->channels[$s['channel'] - 1]), 'Pilih kanal.', 422);
            if ($action !== 'Draf') {
                $plain = trim(preg_replace('/!\[[^\]]*\]\([^)]+\)|[\s*#>_\-]+/u', ' ', $s['body']));
                $this->require(mb_strlen($plain) >= 30 && preg_match('/[\pL\pN]/u', $s['title']), 'Lengkapi judul dan isi minimal 30 karakter teks.', 422);
            }
            $s['slug'] = Str::slug($this->text($d, 'slug', 100) ?: mb_substr($s['title'], 0, 90)) ?: 'berita';
            $s['gallery'] = array_values(array_intersect(array_slice((array) ($d['gallery'] ?? []), 0, 4), array_keys($this->photos)));
            foreach (['x', 'y'] as $axis) {
                $s[$axis] = min(100, max(0, (int) ($d[$axis] ?? 50)));
            }
            $s['time'] = null;
            if ($action === 'Terjadwal') {
                $time = strtotime($this->text($d, 'when', 16, 16).'+08:00');
                $this->require($time > time(), 'Pilih waktu mendatang dalam WITA.', 422);
                $s['time'] = $time * 1000;
            }
            if ($action === 'Terbit') {
                $s['time'] = $live['time'] ?? $this->now;
            }
            $s['image'] = $this->saveImage($d, $s['image'] ?? '/assets/city.jpg', true);
            $s['note'] = '';
            if (! $id) {
                $id = $this->nextId();
            }
            if ($action === 'Draf' && $live) {
                $changed = 'Draf revisi disimpan. Versi publik tetap tayang.';
            } elseif ($action === 'Terbit') {
                $changed = 'Berita diterbitkan.';
            } else {
                $changed = 'Status berita diperbarui menjadi '.$action.'.';
            }
        }
        $s['id'] = $id;
        $s['version']++;
        $s['updated'] = $this->now;
        $s['status'] = $action;
        $s['editor'] = $this->user['id'];
        $this->put('stories', $id, $s);
        if ($action === 'Terbit') {
            $this->put('live', $id, $this->publicStory($s));
        }
        $this->decision($s, $action);
        $this->log($action, $id);

        return ['target' => '/ruang/berita', 'message' => $changed];
    }

    public function action(array $d): array
    {
        $op = $this->text($d, 'op', 24, 1);
        $id = (int) ($d['id'] ?? 0);
        $action = $this->text($d, 'action', 30);
        if ($op === 'reset') {
            return $this->resetPassword($d);
        }
        if ($op === 'login') {
            return $this->login($d);
        }
        if ($op === 'comment' || $op === 'report') {
            $this->require($this->config['online'] || $this->enrolled($this->user), 'Kiriman publik dibuka saat portal diluncurkan.', 403);
            $this->limit('submission', 6);
            $body = $this->text($d, 'body', $op === 'report' ? 4000 : 1000, $op === 'report' ? 15 : 3);
            $this->require(empty($d['website']) && preg_match_all('~https?://|www\.~iu', $body) <= 2, 'Kiriman tidak diterima. Periksa tautan.', 422);
            $normalized = mb_strtolower(preg_replace('/[\s\p{Cf}]+/u', '', $body));
            $this->require(mb_strlen($normalized) >= 3, 'Isi pesan terlalu pendek.', 422);
            $this->limit('duplicate-'.$op.'-'.($op === 'comment' ? $id : 0).'-'.$normalized, 1);
            $item = ['id' => $this->nextId(), 'name' => $this->text($d, 'name', 60, 1), 'time' => $this->now, 'body' => $body];
            if ($op === 'comment') {
                $this->require((bool) $this->get('live', $id), 'Berita tidak tersedia.', 404);
                $this->put('comments', $item['id'], $item + ['story' => $id, 'approved' => false]);

                return ['message' => 'Komentar menunggu persetujuan redaksi.'];
            }
            $this->put('reports', $item['id'], $item + ['status' => 'Baru', 'location' => $this->text($d, 'location', 120, 1), 'title' => $this->text($d, 'title', 150, 1), 'image' => $this->saveImage($d)]);

            return ['message' => 'Laporan LP-'.$item['id'].' diterima oleh redaksi.'];
        }
        $this->require((bool) $this->user, 'Masuk kembali ke ruang redaksi.', 401);
        $u = $this->user;
        if ($op === 'logout') {
            DB::table('sessions')->where('token', $this->session)->delete();
            $this->changed = true;

            return ['cookie' => '', 'target' => '/'];
        }
        if ($op === 'account') {
            return $this->account($d, $action);
        }
        $this->require($this->enrolled($u), 'Ganti kata sandi dan aktifkan autentikator melalui Akun dahulu.');
        if ($op === 'revoke') {
            return $this->revoke($d);
        }
        if (in_array($op, ['save', 'status', 'thread'], true)) {
            return $this->article($d, $id, $action, $op);
        }
        if ($op === 'readAlerts') {
            $alerts = $this->get('alerts', $u['id'], []);
            foreach ($alerts as &$alert) {
                $alert['read'] = true;
            }
            $this->put('alerts', $u['id'], $alerts);

            return ['message' => 'Notifikasi ditandai dibaca.'];
        }
        if ($op === 'media') {
            $this->require(! empty($d['image']), 'Pilih foto.', 422);
            $this->saveImage($d, '', true);
            $this->log('Unggah foto', 0);

            return ['message' => 'Foto ditambahkan.'];
        }
        $this->require($u['role'] === 'admin');
        if (in_array($op, ['permissions', 'batch', 'asset', 'flash', 'snapshot'], true)) {
            return $this->manage($op, $id, $action, $d);
        }
        switch ($op) {
            case 'assign':
                $r = $this->get('reports', $id);
                $status = $d['status'] ?? '';
                $who = (int) ($d['assignee'] ?? 0);
                $this->require($r && in_array($status, ['Baru', 'Ditugaskan', 'Diperiksa', 'Ditolak', 'Selesai'], true));
                if ($status === 'Ditugaskan' || $who) {
                    $this->require(($this->actors[$who]['role'] ?? '') === 'redaksi' && $this->actors[$who]['active'] && $this->rights($this->actors[$who])['assign'], 'Pilih penulis aktif.', 422);
                }
                $r['due'] = $who ? $this->due($this->text($d, 'deadline', 16)) : null;
                if ($who && ($status === 'Ditugaskan' || $who !== ($r['assignee'] ?? 0))) {
                    $this->notifyWriter($who, 'Penugasan · '.$r['title'].($r['due'] ? ' · '.date('d/m/Y H:i', $r['due'] / 1000).' WITA' : ''), '/ruang/laporan#lp-'.$id);
                }
                $r['status'] = $status;
                $r['assignee'] = $who;
                $this->put('reports', $id, $r);
                break;
            case 'moderate':
                $c = $this->get('comments', $id);
                $this->require((bool) $c);
                if ($action === 'delete') {
                    $this->drop('comments', $id);
                } else {
                    $c['approved'] = ! $c['approved'];
                    $this->put('comments', $id, $c);
                }
                break;
            case 'channel':
                $name = $this->text($d, 'name', 28, 1);
                $this->require(! in_array(strtolower($name), array_map('strtolower', $this->channels), true), 'Kanal sudah ada.', 422);
                $this->put('channels', 1, [...$this->channels, $name]);
                break;
            case 'team':
                $name = strtolower($this->text($d, 'login', 48, 3));
                $this->require(preg_match('/^[a-z0-9._-]+$/D', $name) && ! in_array($name, array_column($this->actors, 'login'), true), 'Nama pengguna tidak tersedia.', 422);
                $id = $this->nextId();
                $this->put('staff', $id, ['role' => 'redaksi', 'active' => true, 'login' => $name, 'name' => $this->text($d, 'name', 60, 1), 'id' => $id, 'password' => $this->password($d), 'bio' => '', 'avatar' => '']);
                break;
            case 'toggle':
                $person = $this->actors[$id] ?? null;
                $this->require($person && $person['role'] === 'redaksi');
                $person['active'] = ! $person['active'];
                DB::table('sessions')->where('actor', $id)->delete();
                $this->put('staff', $id, $person);
                break;
            case 'settings':
                $settings = $this->config;
                $settings['tag'] = $this->text($d, 'tag', 45, 1);
                foreach (['contact', 'partner'] as $key) {
                    $value = $this->text($d, $key, 128);
                    $this->require(! $value || filter_var($value, FILTER_VALIDATE_EMAIL), 'Periksa email.', 422);
                    $settings[$key] = $value;
                }
                foreach (['Instagram', 'Facebook', 'X', 'YouTube', 'TikTok'] as $key) {
                    $v = $this->text($d, $key, 240);
                    $domains = ['Instagram' => ['instagram.com'], 'Facebook' => ['facebook.com', 'fb.com'],
                        'X' => ['x.com', 'twitter.com'], 'YouTube' => ['youtube.com', 'youtu.be'], 'TikTok' => ['tiktok.com']];
                    $host = strtolower((string) parse_url($v, PHP_URL_HOST));
                    $official = collect($domains[$key])->contains(fn ($allowed) => $host === $allowed || str_ends_with($host, '.'.$allowed));
                    $this->require(! $v || ($official && str_starts_with($v, 'https://') && ! parse_url($v, PHP_URL_USER)
                        && filter_var($v, FILTER_VALIDATE_URL)), 'Gunakan tautan HTTPS dari '.$key.'.', 422);
                    $settings['social'][$key] = $v;
                }
                foreach (['logo', 'favicon'] as $key) {
                    if (! empty($d[$key])) {
                        $settings[$key] = $this->saveImage(['image' => $d[$key], 'title' => $key], '', true);
                    }
                }
                foreach (['company' => 120, 'address' => 240, 'telephone' => 45, 'publisherName' => 100, 'about' => 800] as $k => $max) {
                    if (array_key_exists($k, $d)) {
                        $settings[$k] = $this->text($d, $k, $max);
                    }
                }
                $settings['online'] = isset($d['online']);
                $this->require(! $settings['online'] || ($settings['contact'] && count($this->all('live'))), 'Isi email redaksi dan terbitkan minimal satu berita asli sebelum membuka portal.', 422);
                $this->put('config', 1, $settings);
                break;
            case 'ads':
                $settings = $this->config;
                foreach (['ga' => '/^G-[A-Z0-9]+$/D', 'publisher' => '/^ca-pub-\d{16}$/D'] as $key => $pattern) {
                    $v = $this->text($d, $key, 32);
                    $this->require(! $v || preg_match($pattern, $v), 'Periksa ID Google.', 422);
                    $settings[$key] = $v;
                }
                foreach (['home-banner', 'sidebar', 'article'] as $key) {
                    $v = $this->text($d, $key, 16);
                    $this->require(! $v || preg_match('/^\d{6,16}$/D', $v), 'ID unit iklan harus angka.', 422);
                    $settings['units'][$key] = $v;
                    $pos = $d['pos-'.$key] ?? 'after';
                    $this->require(in_array($pos, ['before', 'after'], true), 'Posisi iklan tidak valid.', 422);
                    $settings['positions'][$key] = $pos;
                    $settings['ads'][$key] = isset($d['on-'.$key]) ? $v : '';
                }
                $this->put('config', 1, $settings);
                break;
            default:$this->require(false, 'Perintah tidak dikenali.', 400);
        }
        $this->log(['team' => 'Buat akun', 'toggle' => 'Ubah akses', 'assign' => 'Perbarui laporan', 'settings' => 'Pengaturan', 'ads' => 'Iklan dan analitik', 'moderate' => 'Moderasi komentar', 'channel' => 'Tambah kanal'][$op], $id);

        return ['message' => 'Perubahan disimpan.'];
    }

    public function page(string $path, int $article): array
    {
        $actor = $this->user;
        $private = str_starts_with($path, '/ruang') && $actor;
        $secured = $this->enrolled($actor);
        $account = $private && $path === '/ruang/akun';
        $admin = $private && $secured && $actor['role'] === 'admin';
        $live = $this->all('live');
        $items = $private ? array_values(array_filter($this->all('stories'), fn ($s) => $admin || $s['author'] === $actor['id'])) : $live;
        if ($private && ! $secured) {
            $items = [];
        }
        $liveById = array_column($live, null, 'id');
        $sample = false;
        if (! $private && ! $this->config['online']) {
            $items = array_merge($items, json_decode(file_get_contents('runtime-files/samples.json'), true));
            $sample = true;
        }
        $search = mb_strtolower(trim($this->input['query'] ?? ''));
        $ids = array_column($items, 'id');
        $current = collect($items)->firstWhere('id', $article);
        if ($current && ! $sample && ! $actor && $this->input['method'] === 'GET') {
            DB::statement('INSERT INTO traffic VALUES(?,?,1) ON CONFLICT(story,day) DO UPDATE SET hits=hits+1', [$article, date('Y-m-d')]);
            $this->changed = true;
        }
        $visitor = $this->input['visitor'] ?? '';
        if (! $actor && ! $sample && $this->input['method'] === 'GET' && preg_match('/^[0-9a-f]{32}$/D', $visitor) && ($current || in_array($path, ['/', '/lapor', '/terpopuler', '/tentang', '/kontak', '/privasi', '/tim-redaksi', '/koreksi'], true) || str_starts_with($path, '/penulis/'))) {
            if (DB::table('visitors')->insertOrIgnore(['day' => date('Y-m-d'), 'visitor' => hash('sha256', $visitor)])) {
                DB::table('visitors')->where('day', '<', date('Y-m-d', strtotime('-89 days')))->delete();
                $this->changed = true;
            }
            $track = true;
        }
        $days = [];
        for ($n = 6; $n >= 0; $n--) {
            $days[date('Y-m-d', strtotime("-$n days"))] = 0;
        }
        $counts = [];
        $weekly = [];
        $today = [];
        foreach (DB::table('traffic')->whereIn('story', $ids)->get() as $v) {
            $counts[$v->story] = ($counts[$v->story] ?? 0) + $v->hits;
            if (isset($days[$v->day])) {
                $days[$v->day] += $v->hits;
                $weekly[$v->story] = ($weekly[$v->story] ?? 0) + $v->hits;
                if ($v->day === date('Y-m-d')) {
                    $today[$v->story] = $v->hits;
                }
            }
        }
        foreach ($items as &$s) {
            $sid = $s['id'];
            $s['views'] = $counts[$sid] ?? 0;
            $s['week'] = $weekly[$sid] ?? 0;
            $s['today'] = $today[$sid] ?? 0;
            $s['hasLive'] = isset($liveById[$sid]);
            if ($private && $s['hasLive']) {
                $s['live'] = array_intersect_key($liveById[$sid], array_flip(['id', 'time', 'title', 'slug', 'channel', 'image', 'author', 'status']));
            }
            if ($search !== '') {
                $s['matched'] = mb_strpos(mb_strtolower(implode(' ', [$s['title'], $s['body'], $s['summary'] ?? '', $s['headline'] ?? '', $this->channels[$s['channel'] - 1], $s['live']['title'] ?? ''])), $search) !== false;
            }
            if ($private && $sid !== (int) ($this->input['id'] ?? 0)) {
                unset($s['versions'],$s['thread']);
                $s['body'] = '';
            }
            if (! $private && $sid !== $article) {
                $s['body'] = mb_substr($s['body'], 0, 420);
            }
        }
        unset($s);
        $users = [];
        foreach ($this->actors as $u) {
            if ($private && ! $secured && $u['id'] !== $actor['id']) {
                continue;
            }
            if (! $private && ! ($path === '/tim-redaksi' && $u['active']) && ! in_array($u['id'], array_merge(array_column($items, 'author'), array_column($items, 'editor')), true) && $u['id'] !== ($actor['id'] ?? 0)) {
                continue;
            }
            $fields = ['id', 'name', 'bio', 'avatar', 'role', 'active'];
            if ($admin || $actor && $actor['id'] === $u['id']) {
                $fields[] = 'login';
                if ($private && $secured) {
                    $u['rights'] = $this->rights($u);
                    $fields[] = 'rights';
                }
            }
            $users[] = array_intersect_key($u, array_flip($fields));
        }
        if ($sample) {
            $users[] = ['id' => 0, 'name' => 'Contoh redaksi', 'role' => 'redaksi', 'active' => false];
        }
        $reports = $private && $secured ? array_values(array_filter($this->all('reports'), fn ($r) => $admin || ($r['assignee'] ?? 0) === $actor['id'])) : [];
        $comments = array_values(array_filter($this->all('comments'), fn ($c) => $admin || ($article && $c['approved'] && $c['story'] === $article && $current)));

        $config = $this->config;
        if (! $admin) {
            unset($config['units']);
        }
        if (! $private) {
            $flash = $config['flash'] ?? [];
            if (! isset($liveById[$config['breaking']]) || ($flash['start'] ?? 0) > $this->now || ($flash['end'] ?? PHP_INT_MAX) <= $this->now) {
                $config['breaking'] = 0;
            }
        }

        return ['config' => $config,
            'track' => $track ?? false,
            'analytics' => $secured && $path === '/ruang/statistik' ? $this->analytics($items, $admin) : null,
            'alerts' => $private && $secured ? $this->get('alerts', $actor['id'], []) : [],
            'showBackups' => $admin && $path === '/ruang/cadangan', 'tag' => $this->config['tag'], 'channels' => $this->channels, 'traffic' => array_values($days), 'users' => $users, 'uid' => $actor['id'] ?? null, 'stories' => $items, 'comments' => $comments, 'reports' => $reports, 'library' => $private && $secured ? $this->all('library') : [], 'log' => $admin && $path === '/ruang/aktivitas' ? $this->all('log') : [], 'otp' => $private && ! empty($actor['otp']), 'setup' => $account ? (DB::table('sessions')->where('token', $this->session)->value('pending') ?? '') : '',
            'mustSecure' => $private && ! $secured,
            'devices' => $account && $secured ? $this->devices() : [],
            'canRecover' => $account && ! empty($actor['recovery'])];
    }

    public function fileAllowed(string $path): bool
    {
        foreach ($this->all('live') as $s) {
            if ($s['image'] === $path || (str_contains($s['body'], '('.$path.')') && in_array($path, array_column($this->all('library'), 'image'), true))) {
                return true;
            }
        }
        foreach (['logo', 'favicon'] as $f) {
            if (($this->config[$f] ?? '') === $path) {
                return true;
            }
        }
        foreach ($this->actors as $u) {
            if (($u['avatar'] ?? '') === $path) {
                return true;
            }
        }
        if (! $this->enrolled($this->user)) {
            return false;
        }
        if (in_array($path, array_column($this->all('library'), 'image'), true)) {
            return true;
        }
        foreach ($this->all('reports') as $r) {
            if ($r['image'] === $path && ($this->user['role'] === 'admin' || ($r['assignee'] ?? 0) === $this->user['id'])) {
                return true;
            }
        }

        return false;
    }
}
