<?php

declare(strict_types=1);

// Settings come from environment variables. On hosts without environment variables,
// create config.local.php (ignored by git) that returns an array with the same keys.

$env = static function (string $name, string $default = ''): string {
    $value = getenv($name);
    return $value === false || $value === '' ? $default : $value;
};

$config = [
    'db' => [
        'host' => $env('DB_HOST', '127.0.0.1'),
        'port' => $env('DB_PORT', '3306'),
        'name' => $env('DB_NAME', 'pothole_detection'),
        // No default credentials: a missing value must fail, not fall back to root.
        'user' => $env('DB_USER'),
        'pass' => $env('DB_PASS'),
    ],
    'uploads' => [
        'dir' => $env('UPLOADS_DIR', __DIR__ . '/public/uploads'),
        'url_prefix' => '/uploads',
        'max_bytes' => 5 * 1024 * 1024,
    ],
    'cors' => [
        // Exact browser origins, comma separated. Native apps do not need CORS.
        'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', $env('CORS_ALLOWED_ORIGINS'))))),
    ],
    'ml' => [
        // Internal address of the photo checker, for example http://ml:8000.
        // Empty: photos are stored with verification "not_checked".
        'url' => rtrim($env('ML_SERVICE_URL'), '/'),
        'timeout_seconds' => 15,
    ],
];

$local = __DIR__ . '/config.local.php';
if (is_file($local)) {
    $overrides = require $local;
    if (is_array($overrides)) {
        $config = array_replace_recursive($config, $overrides);
    }
}

return $config;
