<?php

declare(strict_types=1);

namespace PotholeDetection;

/** Fixed-window counter stored in MySQL, so it also works on shared hosting. */
final class RateLimiter
{
    public static function hit(string $action, string $subject, int $max, int $windowSeconds): void
    {
        $pdo = Database::get();
        $now = time();
        $expires = $now - ($now % $windowSeconds) + $windowSeconds;
        // Hashed, so the table holds no plain IP addresses or emails.
        $bucket = hash('sha256', "$action|$subject|$expires");

        $pdo->prepare('INSERT INTO rate_limits (bucket, hits, expires_at) VALUES (?, 1, ?) ON DUPLICATE KEY UPDATE hits = hits + 1')
            ->execute([$bucket, $expires]);
        $stmt = $pdo->prepare('SELECT hits FROM rate_limits WHERE bucket = ?');
        $stmt->execute([$bucket]);
        $hits = (int) $stmt->fetchColumn();

        if (random_int(1, 100) === 1) {
            $pdo->prepare('DELETE FROM rate_limits WHERE expires_at < ?')->execute([$now]);
        }
        if ($hits > $max) {
            header('Retry-After: ' . ($expires - $now));
            throw new ApiException(429, 'rate_limited', 'Too many attempts. Try again later.');
        }
    }
}
