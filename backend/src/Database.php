<?php

final class Database {
    private static ?\PDO $pdo = null;

    public static function get(): \PDO {
        if (self::$pdo) return self::$pdo;

        $cfg = require __DIR__ . '/../config.php';
        $db = $cfg['db'];
        $charset = $db['charset'] ?? 'utf8mb4';
        $collation = $db['collation'] ?? null;
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=%s',
            $db['host'], $db['port'], $db['name'], $charset
        );
        $opt = [
            \PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION,
            \PDO::ATTR_DEFAULT_FETCH_MODE => \PDO::FETCH_ASSOC,
            \PDO::MYSQL_ATTR_MULTI_STATEMENTS => false,
        ];
        self::$pdo = new \PDO($dsn, $db['user'], $db['pass'], $opt);
        if (is_string($collation) && $collation !== '') {
            // Ensure the connection uses the desired collation
            self::$pdo->exec("SET NAMES " . self::$pdo->quote($charset, \PDO::PARAM_STR) . " COLLATE " . $collation);
        }
        return self::$pdo;
    }
}
