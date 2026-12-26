<?php

declare(strict_types=1);

namespace PotholeDetection;

final class Config
{
    /** @var array<string, array<string, mixed>>|null */
    private static ?array $values = null;

    /** @return array<string, mixed> */
    public static function section(string $name): array
    {
        self::$values ??= require __DIR__ . '/../config.php';
        return self::$values[$name];
    }
}
