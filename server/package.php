<?php

// Build from the repository root. Never recurse over the checkout, storage or bootstrap cache.
if (PHP_SAPI !== 'cli') {
    exit;
}
chdir(__DIR__.'/../backend');
if (! extension_loaded('zip') || ! is_file('vendor/autoload.php')) {
    throw new RuntimeException('Install ext-zip and production dependencies.');
}
$installed = json_decode(file_get_contents('vendor/composer/installed.json'), true, 512, JSON_THROW_ON_ERROR);
if ($installed['dev'] ?? true) {
    throw new RuntimeException('Run composer install --no-dev before packaging.');
}
$target = '../release/MediaIntelektual-cPanel.zip';
$zip = new ZipArchive;
if ($zip->open($target, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
    throw new RuntimeException('Cannot create release archive');
}
function includePath(ZipArchive $zip, string $path, string $name): void
{
    if (is_link($path)) {
        throw new RuntimeException("Unexpected link $path");
    }
    if (is_dir($path)) {
        foreach (scandir($path) as $child) {
            if (in_array($child, ['.', '..', '.git', '.github', '.gitignore', '.gitattributes'], true)) {
                continue;
            }
            includePath($zip, "$path/$child", "$name/$child");
        }

        return;
    }
    if (! is_file($path) || preg_match('~(^|/)(\.env($|\.(?!example$))|initial-accounts\.json$)|\.(sqlite[0-9]*|enc|log|pem|key|zip)$~i', $path)) {
        throw new RuntimeException("Missing or unsafe file $path");
    }
    if (! $zip->addFile($path, $name)) {
        throw new RuntimeException("Cannot add $name");
    }
}
foreach (['app', 'artisan', 'bootstrap/app.php', 'bootstrap/providers.php', 'config', 'database/mediaintel.sql', 'lang', 'routes', 'vendor', 'composer.json', 'composer.lock', '.env.example', 'resources/portal/head.html', 'resources/portal/photos.json', 'resources/portal/closed.html'] as $path) {
    includePath($zip, $path, "mediaintel/$path");
}
foreach (['bootstrap/cache', 'resources/views', 'storage/app/private/media', 'storage/app/private/documents', 'storage/app/private/backups', 'storage/framework/views', 'storage/framework/cache/data', 'storage/framework/sessions', 'storage/logs'] as $path) {
    $zip->addEmptyDir("mediaintel/$path");
}
$zip->addFromString('mediaintel/.htaccess', "Require all denied\n");
foreach (['INSTALASI-CPANEL.md', 'PANDUAN-REDAKSI.md'] as $doc) {
    includePath($zip, "../docs/$doc", "mediaintel/docs/$doc");
}
foreach (['.htaccess', 'assets', 'licenses', 'portal.js', 'seed.js', 'enhancements.css', 'edition.css'] as $path) {
    includePath($zip, "public/$path", "public_html/$path");
}
$index = str_replace("__DIR__.'/../", "__DIR__.'/../mediaintel/", file_get_contents('public/index.php'), $n);
if ($n !== 3) {
    throw new RuntimeException('Review entry point paths');
}
$zip->addFromString('public_html/index.php', $index);
if (! $zip->close()) {
    throw new RuntimeException('Failed to finish archive');
}
echo hash_file('sha256',$target).'  '.basename($target).PHP_EOL;
