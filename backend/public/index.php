<?php
// Single entrypoint for the API. Run with:
// php -S 0.0.0.0:8080 -t backend/public backend/public/index.php

declare(strict_types=1);

require_once __DIR__ . '/../src/Response.php';
Response::cors();

// Route handling
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

// Normalize double slashes
$path = preg_replace('#/+#', '/', $path);

// Controllers
require_once __DIR__ . '/../src/Controllers/HealthController.php';
require_once __DIR__ . '/../src/Controllers/EventController.php';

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

http_response_code(404);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['error' => 'Not found']);

