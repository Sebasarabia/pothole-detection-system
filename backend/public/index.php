<?php

declare(strict_types=1);

// Single entry point. Development server: php -S 127.0.0.1:8080 -t public public/index.php

use PotholeDetection\ApiException;
use PotholeDetection\Controllers\EventController;
use PotholeDetection\Controllers\HealthController;
use PotholeDetection\Controllers\UserController;
use PotholeDetection\Response;

$path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

if (PHP_SAPI === 'cli-server' && preg_match('#^/uploads/\d{8}/([a-f0-9]{32}\.jpg|evt_[a-f0-9.]+\.(jpg|png))$#', $path) === 1) {
    return false; // The development server sends the file itself.
}

require __DIR__ . '/../src/bootstrap.php';

try {
    Response::headers();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'OPTIONS') {
        http_response_code(204);
        return;
    }

    // Also works from a subfolder or without rewrites: /anything/index.php/api/health
    $route = preg_match('#/api(/.*)$#', $path, $m) === 1 ? rtrim($m[1], '/') : '';
    $id = preg_match('#^/events/(\d{1,10})$#', $route, $m) === 1 ? (int) $m[1] : null;

    match (true) {
        $method === 'GET' && $route === '/health' => HealthController::show(),
        $method === 'GET' && $route === '/events' => EventController::index(),
        $method === 'GET' && $id !== null => EventController::show($id),
        $method === 'POST' && $route === '/events' => EventController::create(),
        $method === 'POST' && $route === '/users' => UserController::create(),
        $method === 'POST' && $route === '/login' => UserController::login(),
        $method === 'POST' && $route === '/logout' => UserController::logout(),
        $method === 'GET' && $route === '/me' => UserController::me(),
        default => throw new ApiException(404, 'not_found', 'Not found'),
    };
} catch (ApiException $e) {
    Response::error($e);
} catch (\Throwable $e) {
    // Details go to the server log only.
    error_log((string) $e);
    Response::error(new ApiException(500, 'internal_error', 'Internal server error'));
}
