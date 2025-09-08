<?php
// Rename to config.local.php and customize.
return [
    'db' => [
        'host' => 'db.example.com',
        'name' => 'removed_name',
        'user' => 'removed_user',
        'pass' => 'REMOVED_PASSWORD',
        'port' => '3306',
        'charset' => 'utf8mb4_general_ci',
    ],
    'uploads_dir' => __DIR__ . '/public/uploads',
    'cors' => [
        'allow_origin' => '*',
        'allow_methods' => 'GET,POST,OPTIONS',
        'allow_headers' => 'Content-Type, X-Device-Id',
    ],
];
