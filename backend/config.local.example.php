<?php
// Local development configuration for XAMPP/MAMP.
// Copy this file to backend/config.local.php and adjust if needed.
// It overrides values from backend/config.php.

return [
    'db' => [
        // XAMPP (default): host 127.0.0.1, port 3306, user root, empty password
        // MAMP (default):  host 127.0.0.1, port 8889, user root, password root
        'host' => 'localhost',
        'name' => 'pothole_gyro',
        'user' => 'root',
        // For XAMPP leave empty string "". For MAMP set to "root".
        'pass' => 'root',
        'port' => '3306', // change to '8889' for MAMP default
        'charset' => 'utf8mb4',
        'collation' => 'utf8mb4_unicode_ci',
    ],
    'uploads' => [
        // Make sure this directory exists and is writable by Apache
        'dir' => __DIR__ . '/public/uploads',
        'url_prefix' => '/uploads',
        'max_bytes' => 10 * 1024 * 1024, // 10 MB for local dev
    ],
    'cors' => [
        // Restrict to your frontend origin if desired (e.g., http://localhost:19006)
        'allow_origin' => '*',
        'allow_methods' => 'GET,POST,OPTIONS',
        'allow_headers' => 'Content-Type, X-Device-Id, Authorization',
    ],
    'security' => [
        // Optional pepper for password hashing (set as env var in production)
        'password_pepper' => getenv('PASSWORD_PEPPER') ?: '',
    ],
    'features' => [
        // Keep auth on by default; set false if you want to POST events without tokens locally
        'require_auth_events' => true,
    ],
];

