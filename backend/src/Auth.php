<?php

require_once __DIR__ . '/Database.php';

final class Auth {
    public static function getBearerToken(): ?string {
        $hdr = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['Authorization'] ?? null;
        if (!$hdr && function_exists('apache_request_headers')) {
            $headers = apache_request_headers();
            foreach ($headers as $k => $v) {
                if (strcasecmp($k, 'Authorization') === 0) { $hdr = $v; break; }
            }
        }
        if (!$hdr) return null;
        if (preg_match('/^Bearer\s+([A-Za-z0-9]+)$/', trim($hdr), $m)) return $m[1];
        return null;
    }

    public static function userFromToken(): ?array {
        $token = self::getBearerToken();
        if (!$token) return null;
        $pdo = Database::get();
        $stmt = $pdo->prepare('SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = :t AND s.expires_at > NOW()');
        $stmt->execute([':t' => $token]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function requireUser(): array {
        $u = self::userFromToken();
        if (!$u) { Response::error('Unauthorized', 401); exit; }
        return $u;
    }

    public static function issueToken(int $userId, int $ttlHours = 24*30): array {
        $token = bin2hex(random_bytes(32)); // 64 hex chars
        $pdo = Database::get();
        $now = date('Y-m-d H:i:s');
        $exp = date('Y-m-d H:i:s', time() + $ttlHours * 3600);
        $stmt = $pdo->prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (:t, :u, :c, :e)');
        $stmt->execute([':t' => $token, ':u' => $userId, ':c' => $now, ':e' => $exp]);
        return ['token' => $token, 'expires_at' => $exp];
    }

    public static function logout(): void {
        $token = self::getBearerToken();
        if (!$token) return;
        $pdo = Database::get();
        $stmt = $pdo->prepare('DELETE FROM sessions WHERE token = :t');
        $stmt->execute([':t' => $token]);
    }
}

