<?php

// Local PHP development router. Apache uses public/.htaccess.
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('~^/(?:assets/)?[\w-][\w.-]*\.(?:js|css|woff2|jpg|png|webp|svg|ico)$~D', $uri) && is_file(__DIR__.'/../backend/public'.$uri)) {
    return false;
}
require __DIR__.'/../backend/public/index.php';
