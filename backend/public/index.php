<?php
// Single entrypoint for the API. Run with:
// php -S 0.0.0.0:8080 -t backend/public backend/public/index.php

declare(strict_types=1);

// When using PHP's built-in server, let it serve existing static files
if (PHP_SAPI === 'cli-server') {
    $reqPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $file = realpath(__DIR__ . $reqPath);
    if ($file && str_starts_with($file, realpath(__DIR__)) && is_file($file)) {
        return false; // serve the requested resource as-is
    }
}

require_once __DIR__ . '/../src/Response.php';
Response::cors();

// Route handling
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

// Normalize double slashes
$path = preg_replace('#/+#', '/', $path);

// If the app is served from a subdirectory (e.g., /SDB/backend),
// strip any prefix before /api so routes match consistently.
$apiPos = strpos($path, '/api');
if ($apiPos !== false) {
    $path = substr($path, $apiPos);
}
// Support /api/index.php/... by collapsing it to /api/...
$path = preg_replace('#^/api/index\.php(?:/|$)#', '/api/', $path);

// Controllers
require_once __DIR__ . '/../src/Controllers/HealthController.php';
require_once __DIR__ . '/../src/Controllers/EventController.php';
require_once __DIR__ . '/../src/Controllers/UserController.php';

// Simple routing
if ($path === '/api/health' && $method === 'GET') {
    HealthController::handle();
    exit;
}

if ($path === '/api/events') {
    if ($method === 'GET') { EventController::list(); exit; }
    if ($method === 'POST') { EventController::create(); exit; }
}

if (preg_match('#^/api/events/(\d+)$#', $path, $m)) {
    if ($method === 'GET') { EventController::getOne((int)$m[1]); exit; }
}

if ($path === '/api/users' && $method === 'POST') {
    UserController::create();
    exit;
}

if ($path === '/api/login' && $method === 'POST') { UserController::login(); exit; }
if ($path === '/api/me' && $method === 'GET') { UserController::me(); exit; }
if ($path === '/api/logout' && $method === 'POST') { UserController::logout(); exit; }

http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['error' => 'Not found']);
