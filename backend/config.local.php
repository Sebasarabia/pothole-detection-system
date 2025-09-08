<?php
// Rename to config.local.php and customize.
return [
    'db' => [
        'host' => 'db.example.com',
        'name' => 'removed_name',
        'user' => 'removed_user',
        'pass' => 'REMOVED_PASSWORD',
        'port' => '3306',
        'charset' => 'utf8mb4',
        'collation' => 'utf8mb4_unicode_ci',
    ],
    'uploads' => [
        'dir' => __DIR__ . '/public/uploads',
        'url_prefix' => '/uploads',
        'max_bytes' => 2 * 1024 * 1024, // 2 MB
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
