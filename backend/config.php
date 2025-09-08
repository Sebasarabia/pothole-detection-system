<?php
// Loads configuration from environment variables with optional local file override.

$cfg = [
    'db' => [
        'host' => getenv('DB_HOST') ?: 'db.example.com',
        'name' => getenv('DB_NAME') ?: 'removed_name',
        'user' => getenv('DB_USER') ?: 'removed_user',
        'pass' => getenv('DB_PASS') ?: 'REMOVED_PASSWORD',
        'port' => getenv('DB_PORT') ?: '3306',
        'charset' => 'utf8mb4_general_ci',
    ],
    'uploads_dir' => __DIR__ . '/public/uploads',
    'cors' => [
        'allow_origin' => '*', // adjust for production
        'allow_methods' => 'GET,POST,OPTIONS',
        'allow_headers' => 'Content-Type, X-Device-Id',
    ],
];

// Optional local override: config.local.php should return an array like $cfg
$local = __DIR__ . '/config.local.php';
if (is_file($local)) {
    $localCfg = include $local;
    if (is_array($localCfg)) {
        $cfg = array_replace_recursive($cfg, $localCfg);
    }
}

return $cfg;
