<?php
// Rename to config.local.php and customize.
return [
    'db' => [
        'host' => '127.0.0.1',
        'name' => 'pothole_gyro',
        'user' => 'root',
        'pass' => 'root',
        'port' => '3306',
        'charset' => 'utf8mb4',
        'collation' => 'utf8mb4_unicode_ci',
    ],
    'uploads' => [
        'dir' => __DIR__ . '/public/uploads',
        'url_prefix' => '/uploads',
        'max_bytes' => 10 * 1024 * 1024, // 10 MB for local dev
    ],
    'cors' => [
        'allow_origin' => '*',
        'allow_methods' => 'GET,POST,OPTIONS',
        'allow_headers' => 'Content-Type, X-Device-Id, Authorization',
    ],
    'security' => [
        'password_pepper' => getenv('PASSWORD_PEPPER') ?: '',
    ],
    'features' => [
        'require_auth_events' => true,
    ],
];
