<?php
// Bridge entry for environments without AllowOverride/rewrites.
// Access endpoints as /api/index.php/<route>, e.g. /api/index.php/health

// Normalize REQUEST_URI so /api/index.php/... becomes /api/...
$uri = $_SERVER['REQUEST_URI'] ?? '/api';
$script = $_SERVER['SCRIPT_NAME'] ?? '/api/index.php';
if (strpos($uri, $script) === 0) {
    $suffix = substr($uri, strlen($script));
    if ($suffix === false) { $suffix = ''; }
    $_SERVER['REQUEST_URI'] = '/api' . ($suffix ?: '');
}

$target = __DIR__ . '/../public/index.php';
if (!is_file($target)) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Backend entrypoint not found at: $target\n";
    exit;
}
require $target;

