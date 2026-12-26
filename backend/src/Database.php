<?php

declare(strict_types=1);

namespace PotholeDetection;

final class Database
{
    private static ?\PDO $pdo = null;

    public static function get(): \PDO
    {
        if (self::$pdo !== null) {
            return self::$pdo;
        }
        $db = Config::section('db');
        if ($db['user'] === '') {
            throw new \RuntimeException('DB_USER is not configured');
        }
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $db['host'], $db['port'], $db['name']);
        $pdo = new \PDO($dsn, $db['user'], $db['pass'], [
            \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
            \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
            \PDO::ATTR_EMULATE_PREPARES => false,
            \PDO::ATTR_TIMEOUT => 5,
        ]);
        // One clock for sessions and rate limits, whatever the server time zone is.
        $pdo->exec("SET time_zone = '+00:00'");
        return self::$pdo = $pdo;
    }
}
