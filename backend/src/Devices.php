<?php

declare(strict_types=1);

namespace PotholeDetection;

final class Devices
{
    /** @param array<string, mixed> $body */
    public static function register(array $body): ?int
    {
        $uid = trim(Request::string($body, 'device_id', 128));
        $platform = trim(Request::string($body, 'platform', 32));
        if ($uid === '') {
            return null;
        }
        $pdo = Database::get();
        $pdo->prepare('INSERT INTO devices (device_uid, platform) VALUES (?, ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)')
            ->execute([$uid, $platform === '' ? null : $platform]);
        return (int) $pdo->lastInsertId();
    }
}
