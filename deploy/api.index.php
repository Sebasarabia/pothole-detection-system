<?php
// Place this file at your web root as htdocs/api/index.php on InfinityFree.
// It forwards /api/* requests to the backend front controller.

$target = __DIR__ . '/../backend/public/index.php';
if (!is_file($target)) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Backend entrypoint not found at: $target\n";
    exit;
}
require $target;

