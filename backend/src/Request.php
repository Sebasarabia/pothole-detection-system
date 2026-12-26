<?php

declare(strict_types=1);

namespace PotholeDetection;

final class Request
{
    /** @return array<string, mixed> */
    public static function json(int $maxBytes = 16384): array
    {
        $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
        if ($raw === false || strlen($raw) > $maxBytes) {
            throw new ApiException(413, 'payload_too_large', 'Request body is too large');
        }
        $body = json_decode($raw, true, 8);
        if (!is_array($body)) {
            throw new ApiException(400, 'invalid_json', 'Invalid JSON body');
        }
        return $body;
    }

    /** @param array<string, mixed> $body */
    public static function string(array $body, string $key, int $maxLength): string
    {
        $value = $body[$key] ?? '';
        if (!is_string($value) || !mb_check_encoding($value, 'UTF-8') || mb_strlen($value, 'UTF-8') > $maxLength) {
            throw new ApiException(400, 'invalid_' . $key, "Invalid $key");
        }
        return $value;
    }

    /** @param array<string, mixed> $body */
    public static function number(array $body, string $key, float $min, float $max, bool $required = false): ?float
    {
        $value = $body[$key] ?? null;
        if ($value === null && !$required) {
            return null;
        }
        if ((!is_int($value) && !is_float($value)) || $value < $min || $value > $max) {
            throw new ApiException(400, 'invalid_' . $key, "Invalid $key");
        }
        return (float) $value;
    }

    public static function clientIp(): string
    {
        // Behind a proxy, let the web server set this (Apache mod_remoteip, nginx realip).
        // Reading X-Forwarded-For here would let clients choose their own address.
        return (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    }
}
