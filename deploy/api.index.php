<?php
// Place this file at your web root as htdocs/api/index.php on InfinityFree.
// It forwards /api/* requests to the backend front controller.

// Normalize REQUEST_URI so /api/index.php/... becomes /api/...
$uri = $_SERVER['REQUEST_URI'] ?? '/api';
$script = $_SERVER['SCRIPT_NAME'] ?? '/api/index.php';
// Some hosts set SCRIPT_NAME without leading path; be defensive
if (strpos($uri, $script) === 0) {
    $suffix = substr($uri, strlen($script));
    if ($suffix === false) { $suffix = ''; }
    $_SERVER['REQUEST_URI'] = '/api' . ($suffix ?: '');
}

$target = __DIR__ . '/../backend/public/index.php';
if (!is_file($target)) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Backend entrypoint not found at: $target\n";
    exit;
}
require $target;
