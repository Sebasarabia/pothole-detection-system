<?php
// Loads configuration from environment variables with optional local file override.

$cfg = [
    'db' => [
        'host' => getenv('DB_HOST') ?: 'db.example.com',
        'name' => getenv('DB_NAME') ?: 'removed_name',
        'user' => getenv('DB_USER') ?: 'removed_user',
        'pass' => getenv('DB_PASS') ?: 'REMOVED_PASSWORD',
        'port' => getenv('DB_PORT') ?: '3306',
        // Use a valid MySQL charset here (not a collation)
        'charset' => getenv('DB_CHARSET') ?: 'utf8mb4',
        // Optional: preferred collation for connections
        'collation' => getenv('DB_COLLATION') ?: 'utf8mb4_unicode_ci',
    ],
    // Uploads settings (InfinityFree-friendly defaults)
    'uploads' => [
        // Disk directory where images are saved
        'dir' => __DIR__ . '/public/uploads',
        // Public URL prefix that maps to the directory above
        'url_prefix' => '/uploads',
        // Soft limit to avoid very large images on free hosts (bytes)
        'max_bytes' => 2 * 1024 * 1024, // 2 MB
    ],
    // Backward-compat: older configs may still use 'uploads_dir'
    'uploads_dir' => __DIR__ . '/public/uploads',
    'security' => [
        // Optional pepper for password hashing (set via env in production)
        'password_pepper' => getenv('PASSWORD_PEPPER') ?: '',
    ],
    'features' => [
        // Require auth (Bearer token) for POST /api/events
        'require_auth_events' => true,
    ],
    'cors' => [
        'allow_origin' => '*', // adjust for production
        'allow_methods' => 'GET,POST,OPTIONS',
        'allow_headers' => 'Content-Type, X-Device-Id, Authorization',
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
