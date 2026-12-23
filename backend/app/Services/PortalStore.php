<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

final class PortalStore
{
    // Serialize writers before reading revisions, sessions and the common ID sequence.
    public static function lock(): void
    {
        if (! DB::table('portal_lock')->where('id', 1)->lockForUpdate()->first()) {
            throw new RuntimeException('Install database first.');
        }
    }

    public function execute(array $input): array
    {
        $created = [];
        try {
            return DB::transaction(function () use ($input, &$created) {
                $method = $input['method'];
                if (in_array($method, ['POST', 'TICK'], true)) {
                    self::lock();
                }
                $edition = new Edition($input);
                try {
                    $result = match ($method) {
                        'POST' => $edition->action($input['data']),
                        'TICK' => [],
                        'MEDIA' => ['allowed' => $edition->fileAllowed($input['path'])],
                        default => ['db' => $edition->page($input['path'], $input['article'])],
                    };
                } catch (RuntimeException $error) {
                    if (! in_array($error->getCode(), [400, 401, 403, 404, 409, 422, 429], true)) {
                        throw $error;
                    }

                    // Preserve throttling counters on rejected requests.
                    return ['status' => $error->getCode(), 'error' => $error->getMessage()];
                }
                if (! empty($result['db']['showBackups'])) {
                    $result['db']['backups'] = Vault::listing();
                }
                foreach ($edition->media as $file => $bytes) {
                    $path = 'media/'.$file;
                    if (! Storage::disk('local')->put($path, $bytes)) {
                        throw new RuntimeException('Media write failed');
                    }
                    $created[] = $path;
                }
                if (isset($result['snapshot'])) {
                    if ($result['snapshot'] === 'create') {
                        Vault::backup('manual');
                    } else {
                        Vault::restore($result['copy']);
                    }
                    unset($result['snapshot'],$result['copy']);
                }

                return $result;
            });
        } catch (\Throwable $e) {
            foreach ($created as $path) {
                Storage::disk('local')->delete($path);
            }
            throw $e;
        }
    }
}
