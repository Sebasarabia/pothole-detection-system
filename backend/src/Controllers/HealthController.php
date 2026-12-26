<?php

declare(strict_types=1);

namespace PotholeDetection\Controllers;

use PotholeDetection\Database;
use PotholeDetection\Response;

final class HealthController
{
    public static function show(): void
    {
        try {
            Database::get()->query('SELECT 1');
        } catch (\Throwable $e) {
            error_log('Health check failed: ' . $e->getMessage());
            Response::json(['status' => 'error'], 503);
            return;
        }
        Response::json(['status' => 'ok']);
    }
}
