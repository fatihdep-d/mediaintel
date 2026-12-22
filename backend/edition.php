<?php

use App\Services\Edition;
use Illuminate\Database\Capsule\Manager as Capsule;

require __DIR__.'/vendor/autoload.php';
require_once __DIR__.'/app/Services/Edition.php';

date_default_timezone_set('Asia/Makassar');
$input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
if (! is_file($argv[1])) {
    touch($argv[1]);
}
$db = new Capsule;
$db->addConnection(['driver' => 'sqlite', 'database' => $argv[1]]);
$db->setAsGlobal();
$connection = $db->getConnection();
if (isset($argv[2])) {
    require __DIR__.'/restore.php';
    restoreEditorialData($connection, $argv[2]);
    echo json_encode(['ok' => true]);
    exit;
}
$result = $connection->transaction(function () use ($input) {
    $service = new Edition($input);
    try {
        $out = match ($input['method']) {
            'POST' => $service->action($input['data']),
            'MEDIA' => ['allowed' => $service->fileAllowed($input['path'])],
            'TICK' => [],
            default => ['db' => $service->page($input['path'], $input['article'])]
        };
    } catch (RuntimeException $e) {
        if (! in_array($e->getCode(), [400, 401, 403, 404, 409, 422, 429], true)) {
            throw $e;
        }
        $out = ['error' => $e->getMessage(), 'status' => $e->getCode()];
    }

    return $out + ['changed' => $service->changed, 'media' => $service->media];
});
echo json_encode($result, JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE | JSON_UNESCAPED_SLASHES);
