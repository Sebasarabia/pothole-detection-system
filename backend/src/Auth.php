<?php

declare(strict_types=1);

namespace PotholeDetection;

final class Auth
{
    private const SESSION_DAYS = 30;

    /** @return array{id: int, email: string, name: ?string} */
    public static function requireUser(): array
    {
        $token = self::bearerToken();
        if ($token !== null) {
            $stmt = Database::get()->prepare(
                'SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
                 WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()'
            );
            $stmt->execute([hash('sha256', $token)]);
            $user = $stmt->fetch();
            if ($user !== false) {
                return ['id' => (int) $user['id'], 'email' => $user['email'], 'name' => $user['name']];
            }
        }
        throw new ApiException(401, 'unauthorized', 'Unauthorized');
    }

    /** @return array{token: string, expires_at: string} */
    public static function issueToken(int $userId): array
    {
        $pdo = Database::get();
        $pdo->prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= UTC_TIMESTAMP()')->execute([$userId]);

        // Only the hash is stored: a leaked database does not leak usable sessions.
        $token = bin2hex(random_bytes(32));
        $expires = time() + self::SESSION_DAYS * 86400;
        $pdo->prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
            ->execute([hash('sha256', $token), $userId, gmdate('Y-m-d H:i:s', $expires)]);
        return ['token' => $token, 'expires_at' => gmdate(DATE_ATOM, $expires)];
    }

    public static function logout(): void
    {
        $token = self::bearerToken();
        if ($token !== null) {
            Database::get()->prepare('DELETE FROM sessions WHERE token_hash = ?')->execute([hash('sha256', $token)]);
        }
    }

    private static function bearerToken(): ?string
    {
        // X-Authorization is for hosts that remove the Authorization header.
        foreach (['HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION', 'HTTP_X_AUTHORIZATION'] as $key) {
            if (preg_match('/^Bearer ([a-f0-9]{64})$/', (string) ($_SERVER[$key] ?? ''), $m) === 1) {
                return $m[1];
            }
        }
        return null;
    }
}
