<?php
// The PHP server is private to this run. Never serve raw files from the project.
$key = getenv('MI_GATE');
if (!$key || !hash_equals($key, $_SERVER['HTTP_X_MI_GATE'] ?? '')) {
    http_response_code(404);
    exit;
}
unset($_SERVER['HTTP_X_MI_GATE']);
$_SERVER['SCRIPT_NAME']='/index.php';
$_SERVER['SCRIPT_FILENAME']=__DIR__.'/public/index.php';
require __DIR__.'/public/index.php';
