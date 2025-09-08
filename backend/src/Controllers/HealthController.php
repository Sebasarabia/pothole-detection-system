<?php

require_once __DIR__ . '/../Database.php';
require_once __DIR__ . '/../Response.php';

final class HealthController {
    public static function handle(): void {
        // Basic health
        $resp = ['status' => 'ok'];
        try {
            $pdo = Database::get();
            // Simple query to check connectivity
            $pdo->query('SELECT 1');
            $resp['db'] = 'ok';
        } catch (\Throwable $e) {
            $resp['db'] = 'error';
            $resp['db_error'] = $e->getMessage();
        }
        Response::json($resp);
    }
}

