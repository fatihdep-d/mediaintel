<?php

// Integration check against a dedicated, EMPTY local database. Never loads production records.
use App\Services\Installation;
use App\Services\PortalStore;
use App\Services\Vault;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use PragmaRX\Google2FA\Google2FA;

require __DIR__.'/../backend/vendor/autoload.php';
$app = require __DIR__.'/../backend/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

function ensure(bool $ok, string $message): void
{
    if (! $ok) {
        throw new RuntimeException($message);
    }
}
ensure(app()->environment('local', 'testing') && config('database.connections.mysql.host') === '127.0.0.1' &&
    DB::selectOne('SELECT DATABASE() AS db')->db === 'mi_rehearsal' && ! DB::select('SHOW TABLES'), 'Use an empty local mi_rehearsal database');
$dir = __DIR__.'/../.runtime/test-'.bin2hex(random_bytes(6));
mkdir($dir, 0700, true);
config(['filesystems.disks.local.root' => $dir.'/store']);
Storage::forgetDisk('local');

$file = bin2hex(random_bytes(24)).'.jpg';
copy(__DIR__.'/../frontend/assets/city.jpg', $dir.'/'.$file);
$source = new PDO('sqlite:'.$dir.'/source.sqlite');
$source->exec('CREATE TABLE items(kind TEXT,id INTEGER,payload TEXT); CREATE TABLE traffic(story INTEGER,day TEXT,hits INTEGER);');
$insert = $source->prepare('INSERT INTO items VALUES (?,?,?)');
foreach (['admin', 'redaksi'] as $i => $role) {
    $insert->execute(['staff', $i + 1, json_encode(['role' => $role, 'id' => $i + 1, 'name' => $role, 'login' => $role, 'active' => true, 'avatar' => ''])]);
}
$insert->execute(['channels', 1, '["Daerah"]']);
$insert->execute(['config', 1, json_encode(['online' => true, 'tag' => 'Portal', 'contact' => '', 'ga' => '', 'publisher' => '', 'breaking' => 0, 'ads' => [], 'social' => []])]);
$story = ['id' => 1001, 'title' => 'Berita uji', 'body' => str_repeat('Naskah ', 80).'ujipencarian', 'slug' => 'berita-uji', 'channel' => 1, 'status' => 'Terbit', 'time' => time() * 1000, 'updated' => time() * 1000, 'author' => 2, 'editor' => 1, 'image' => '/media/'.$file, 'gallery' => [], 'views' => 0];
$insert->execute(['live', 1001, json_encode($story)]);
$insert->execute(['stories', 1001, json_encode($story + ['version' => 1, 'versions' => [], 'thread' => [], 'note' => ''])]);
$source->prepare('INSERT INTO traffic VALUES(1001,?,8)')->execute([date('Y-m-d')]);
$insert = $source = null;
$counts = (new Installation)->run($dir.'/source.sqlite', $dir);
ensure($counts === ['stories' => 1, 'live' => 1, 'media' => 1], 'Migration mismatch');
ensure(Storage::disk('local')->get('media/'.$file) === file_get_contents($dir.'/'.$file), 'Image mismatch');
$store = new PortalStore;
$read = fn ($cookie = '') => $store->execute(['method' => 'GET', 'article' => 0, 'path' => '/ruang/tulis', 'query' => 'ujipencarian', 'id' => 1001, 'cookie' => $cookie])['db'];
$post = fn ($cookie, $data) => $store->execute(['method' => 'POST', 'ip' => '127.0.0.1', 'cookie' => $cookie, 'data' => $data]);
$accounts = json_decode(Storage::disk('local')->get('initial-accounts.json'), true);
$cookies = [];
foreach (['admin', 'redaksi'] as $role) {
    $login = $post('', ['op' => 'login', 'role' => $role, 'login' => $role, 'password' => $accounts[$role]]);
    $pending = $login['cookie'];
    ensure($post($pending, ['op' => 'save'])['status'] === 403, 'MFA enrollment required');
    $setup = $store->execute(['method' => 'GET', 'article' => 0, 'path' => '/ruang/akun', 'cookie' => $pending])['db']['setup'];
    $passwords[$role] = bin2hex(random_bytes(18));
    $cookies[$role] = $post($pending, ['op' => 'account', 'action' => 'enable', 'name' => $role, 'password' => $passwords[$role], 'current' => $accounts[$role], 'code' => (new Google2FA)->getCurrentOtp($setup)])['cookie'];
    ensure(! $read($pending)['uid'], 'Session rotation');
}
$a = $cookies['admin'];
$r = $cookies['redaksi'];
ensure($post($r, ['op' => 'settings'])['status'] === 403, 'Writer access');
$before = $read($a)['stories'][0];
ensure($before['views'] === 8 && $before['matched'], 'Traffic and full text');
$store->execute(['method' => 'TICK']);
$save = ['op' => 'save', 'id' => 1001, 'channel' => 1, 'title' => 'Revisi', 'body' => $story['body']];
ensure(isset($post($r, $save + ['action' => 'Tinjauan', 'version' => 1])['message']), 'Submission');
ensure($read($a)['stories'][0]['live']['title'] === 'Berita uji', 'Preserve live version');
ensure($post($a, $save + ['action' => 'Terbit', 'version' => 1])['status'] === 409, 'Stale version');
$post($a, $save + ['action' => 'Terjadwal', 'version' => 2, 'when' => date('Y-m-d\TH:i', time() + 3600)]);
$row = DB::table('items')->where('kind', 'stories')->where('id', 1001);
$future = json_decode($row->value('payload'), true);
ensure($future['status'] === 'Terjadwal', 'Schedule');
$future['time'] = 100;
$row->update(['payload' => json_encode($future)]);
$store->execute(['method' => 'TICK']);
ensure($read($a)['stories'][0]['live']['title'] === 'Revisi', 'Scheduler');
$post($a, ['op' => 'snapshot', 'action' => 'create']);
$key = Vault::listing()[0];
$post($a, ['op' => 'status', 'action' => 'Arsip', 'id' => 1001, 'version' => 4]);
ensure(! $read($a)['stories'][0]['hasLive'], 'Archive');
$restore = ['op' => 'snapshot', 'action' => 'restore', 'copy' => $key, 'current' => $passwords['admin']];
ensure($post($a, $restore)['status'] === 422, 'Require confirmation');
ensure(isset($post($a, $restore + ['confirm' => 'PULIHKAN'])['message']), 'Restore');
ensure(! $read($a)['uid'] && ! $read($r)['uid'], 'Revoke all sessions');
ensure(DB::table('items')->where('kind','live')->count() === 1 && count(Vault::listing()) === 2, 'Safety backup');
echo "OK: 1 story, 1 live version, 1 identical JPEG, 8 views, 2FA, roles, scheduled publication, encrypted backup, restore, revocation\n";
