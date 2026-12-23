<?php

namespace App\Http\Controllers;

use App\Services\PortalStore;
use App\Services\PublicationPage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

final class Publication
{
    private const HEADERS = [
        'X-Frame-Options' => 'DENY', 'X-Content-Type-Options' => 'nosniff',
        'Cache-Control' => 'private, no-store', 'X-Robots-Tag' => 'noindex, nofollow',
        'Referrer-Policy' => 'strict-origin-when-cross-origin',
        'Cross-Origin-Resource-Policy' => 'same-origin',
        'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=()',
    ];

    public function __invoke(Request $r, PortalStore $store): Response
    {
        $origin = rtrim(config('app.url'), '/');
        $local = app()->environment(['local', 'testing']) && in_array($r->getHost(), ['localhost', '127.0.0.1']);
        abort_unless($r->getSchemeAndHttpHost() === $origin && ($local || $r->isSecure()), 403);
        $path = '/'.trim($r->path(), '/');
        $ip = $r->ip() ?? '';
        $media = preg_match('~^/media/[a-f0-9]{48}\.jpg$~D', $path);
        abort_if(strlen($r->getRequestUri()) > 4096, 414);
        if (! $media && ! app()->environment('testing')) {
            abort_unless(RateLimiter::attempt('mi:'.hash('sha256', $ip), 120, fn () => true, 60), 429);
        }
        $name = $local ? 'mi_local' : '__Host-mi';
        $reader = $local ? 'mi_reader' : '__Host-mi-reader';
        $known = $r->cookies->get($reader, '');
        $visitor = preg_match('/^[0-9a-f]{32}$/D', $known) ? $known : bin2hex(random_bytes(16));
        $query = $r->query();
        foreach ($query as $value) {
            abort_unless(is_string($value), 400);
        }
        abort_if(mb_strlen($query['q'] ?? '') > 180, 400);
        $id = $path === '/berita' ? (int) ($query['id'] ?? 0) : (preg_match('~^/berita/(\d+)(?:/[a-z0-9-]+)?$~D', $path, $m) ? (int) $m[1] : 0);
        $ua = $r->userAgent() ?? '';
        $browser = match (true) {
            (bool) preg_match('/Edg/i', $ua) => 'Edge',
            (bool) preg_match('/Firefox|FxiOS/i', $ua) => 'Firefox',
            (bool) preg_match('/Chrome|CriOS/i', $ua) => 'Chrome',
            str_contains($ua, 'Safari') => 'Safari',default => 'Browser'
        };
        $device = preg_match('/Android|iPhone|iPad|Windows|Macintosh|Linux/i', $ua, $m) ? $m[0] : 'Lain';
        $args = ['path' => $path, 'method' => $r->method(), 'ip' => $ip, 'visitor' => $visitor, 'cookie' => $r->cookies->get($name, ''),
            'article' => $id, 'id' => (int) ($query['id'] ?? (preg_match('~^/ruang/tulis/(\d+)$~D', $path, $m) ? $m[1] : 0)),
            'days' => $query['hari'] ?? null, 'interval' => $query['grup'] ?? null, 'query' => $query['q'] ?? '', 'device' => $browser.' · '.$device];

        if ($r->isMethod('POST')) {
            abort_unless($path === '/api' && $r->headers->get('origin') === $origin && $r->headers->get('x-mi-form') === '1' && $r->getContentTypeFormat() === 'json', 403);
            $raw = $r->getContent();
            abort_if(strlen($raw) > 3800000, 413);
            $data = json_decode($raw, true, 8);
            abort_unless(is_array($data) && ! array_is_list($data) && count($data) <= 48, 400);
            foreach ($data as $key => $value) {
                if ($key === 'gallery') {
                    abort_unless(is_array($value) && array_is_list($value) && count($value) <= 4, 400);
                    foreach ($value as $v) {
                        abort_unless(is_string($v) && strlen($v) <= 64, 400);
                    }
                } else {
                    abort_unless(is_scalar($value), 400);
                }
            }
            $out = $store->execute($args + ['data' => $data]);
            $token = $out['cookie'] ?? null;
            $status = $out['status'] ?? 200;
            unset($out['cookie'],$out['status']);
            $response = response()->json($out, $status, self::HEADERS);
            if ($token !== null) {
                $response->withCookie(cookie($name, $token, $token ? 480 : -1, '/', null, ! $local, true, false, 'lax'));
            }

            return $response;
        }
        if ($media) {
            $args['method'] = 'MEDIA';
            $disk = Storage::disk('local');
            abort_unless($store->execute($args)['allowed'] && $disk->exists(ltrim($path, '/')), 404);

            return response()->file($disk->path(ltrim($path, '/')), self::HEADERS + ['Content-Type' => 'image/jpeg']);
        }
        $private = preg_match('~^/(?:admin|redaksi|ruang(?:/[a-z]+(?:/\d+)?)?)$~D', $path);
        abort_unless($private || $id || in_array($path, ['/', '/lapor', '/robots.txt', '/ads.txt', '/sitemap.xml'], true) || isset(PublicationPage::SECTIONS[$path]) || preg_match('~^/penulis/\d+$~D', $path), 404);
        $db = $store->execute($args)['db'];
        if ($db['mustSecure'] && $path !== '/ruang/akun') {
            return response('', 303, self::HEADERS + ['Location' => '/ruang/akun/']);
        }
        if (str_starts_with($path, '/ruang') && ! $db['uid']) {
            return response('', 303, self::HEADERS + ['Location' => '/redaksi/']);
        }
        $page = new PublicationPage($origin, $db);
        $files = $page->machine($path);
        if ($files !== null) {
            return response($files[0], 200, self::HEADERS + ['Content-Type' => $files[1].'; charset=UTF-8']);
        }
        if (! $private && ! $db['config']['online'] && ! $db['uid']) {
            return response(file_get_contents(resource_path('portal/closed.html')), 503, self::HEADERS + ['Retry-After' => '3600']);
        }
        [$body,$status,$headers] = $page->render($path, $id, $query, (bool) $private);
        $response = response($body,$status,$headers + self::HEADERS);
        if ($db['track'] && $visitor !== $known && $status === 200) {
            $response->withCookie(cookie($reader,$visitor,129600,'/',null,! $local,true,false,'lax'));
        }

        return $response;
    }
}
