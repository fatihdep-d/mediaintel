<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\HandleCors;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        using: static function () {
            require __DIR__.'/../routes/web.php';
        },
        commands: __DIR__.'/../routes/console.php'
    )
    ->withMiddleware(function (Middleware $middleware) {
        // The portal uses its existing hashed sessions and same-origin JSON forms.
        $middleware->remove(HandleCors::class);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->render(function (Throwable $e, Request $request) {
            $code = $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 503;
            $message = match ($code) {
                404 => 'Halaman tidak ditemukan.',403 => 'Akses ditolak.',413 => 'Berkas terlalu besar.',429 => 'Terlalu banyak permintaan. Coba lagi sebentar.',
                default => 'Layanan sementara tidak tersedia. Coba lagi nanti.',
            };
            $headers = ['Cache-Control' => 'private, no-store', 'X-Robots-Tag' => 'noindex', 'X-Content-Type-Options' => 'nosniff'];

            return $request->is('api') ? response()->json(['error' => $message], $code, $headers) : response($message, $code, $headers);
        });
    })->create();
