<?php

final class Response {
    public static function cors(): void {
        $cfg = require __DIR__ . '/../config.php';
        header('Access-Control-Allow-Origin: ' . ($cfg['cors']['allow_origin'] ?? '*'));
        header('Access-Control-Allow-Methods: ' . ($cfg['cors']['allow_methods'] ?? 'GET,POST,OPTIONS'));
        header('Access-Control-Allow-Headers: ' . ($cfg['cors']['allow_headers'] ?? 'Content-Type'));
        header('Access-Control-Max-Age: 86400');
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }

    public static function json($data, int $status = 200): void {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    public static function error(string $message, int $status = 400, array $extra = []): void {
        self::json(['error' => $message] + $extra, $status);
    }
}

