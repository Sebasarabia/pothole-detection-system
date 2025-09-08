<?php

require_once __DIR__ . '/../Database.php';
require_once __DIR__ . '/../Response.php';
require_once __DIR__ . '/../Auth.php';

final class EventController {
    public static function list(): void {
        try { $pdo = Database::get(); } catch (\Throwable $e) { Response::error('DB connection error: ' . $e->getMessage(), 500); return; }
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 100;
        if ($limit < 1) $limit = 1;
        if ($limit > 500) $limit = 500;
        $sinceTs = isset($_GET['since_ts']) ? (int)$_GET['since_ts'] : null;

        try {
            if ($sinceTs) {
                $stmt = $pdo->prepare('SELECT id, user_id, device_id, type, severity, lat, lon, ts, delta, mag, jerk, speed_kmh, image_path FROM events WHERE ts >= :since_ts ORDER BY ts DESC LIMIT :limit');
                $stmt->bindValue(':since_ts', $sinceTs, \PDO::PARAM_INT);
                $stmt->bindValue(':limit', $limit, \PDO::PARAM_INT);
                $stmt->execute();
            } else {
                $stmt = $pdo->prepare('SELECT id, user_id, device_id, type, severity, lat, lon, ts, delta, mag, jerk, speed_kmh, image_path FROM events ORDER BY ts DESC LIMIT :limit');
                $stmt->bindValue(':limit', $limit, \PDO::PARAM_INT);
                $stmt->execute();
            }
            $rows = $stmt->fetchAll();
            Response::json(['items' => $rows]);
        } catch (\Throwable $e) {
            Response::error('DB error: ' . $e->getMessage(), 500);
        }
    }

    public static function getOne(int $id): void {
        try { $pdo = Database::get(); } catch (\Throwable $e) { Response::error('DB connection error: ' . $e->getMessage(), 500); return; }
        try {
            $stmt = $pdo->prepare('SELECT * FROM events WHERE id = :id');
            $stmt->execute([':id' => $id]);
            $row = $stmt->fetch();
            if (!$row) { Response::error('Not found', 404); return; }
            Response::json($row);
        } catch (\Throwable $e) {
            Response::error('DB error: ' . $e->getMessage(), 500);
        }
    }

    public static function create(): void {
        $cfg = require __DIR__ . '/../../config.php';
        $requireAuth = $cfg['features']['require_auth_events'] ?? true;
        $userId = null;
        if ($requireAuth) {
            $user = Auth::requireUser();
            $userId = (int)$user['id'];
        }
        try { $pdo = Database::get(); } catch (\Throwable $e) { Response::error('DB connection error: ' . $e->getMessage(), 500); return; }
        $raw = file_get_contents('php://input') ?: '';
        $body = json_decode($raw, true);
        if (!is_array($body)) { Response::error('Invalid JSON body', 400); return; }

        $deviceId = trim((string)($body['device_id'] ?? ($_SERVER['HTTP_X_DEVICE_ID'] ?? '')));
        $type = strtolower(trim((string)($body['type'] ?? 'auto')));
        if (!in_array($type, ['auto','manual'], true)) $type = 'auto';
        $severity = isset($body['severity']) ? trim((string)$body['severity']) : null;
        $lat = isset($body['lat']) ? (float)$body['lat'] : null;
        $lon = isset($body['lon']) ? (float)$body['lon'] : null;
        $ts = isset($body['ts']) ? (int)$body['ts'] : (int)(microtime(true) * 1000);
        $delta = isset($body['delta']) ? (float)$body['delta'] : null;
        $mag = isset($body['mag']) ? (float)$body['mag'] : null;
        $jerk = isset($body['jerk']) ? (float)$body['jerk'] : null;
        $speedKmh = isset($body['speedKmh']) ? (float)$body['speedKmh'] : null;

        // Basic validation
        if (!is_finite($lat) || $lat < -90 || $lat > 90) { Response::error('Invalid lat'); return; }
        if (!is_finite($lon) || $lon < -180 || $lon > 180) { Response::error('Invalid lon'); return; }

        // Device registry (optional)
        $devicePk = null;
        if ($deviceId !== '') {
            $devicePk = self::ensureDevice($pdo, $deviceId, $body['platform'] ?? null);
        }

        // Optional image
        $imagePath = null;
        if (!empty($body['image_base64'])) {
            $mime = in_array($body['image_mime'] ?? '', ['image/jpeg','image/png'], true) ? $body['image_mime'] : 'image/jpeg';
            $imagePath = self::saveImageBase64($body['image_base64'], $mime);
            if ($imagePath === null) { Response::error('Failed to save image'); return; }
        }

        try {
            $stmt = $pdo->prepare('INSERT INTO events (user_id, device_id, type, severity, lat, lon, ts, delta, mag, jerk, speed_kmh, image_path) VALUES (:user_id, :device_id, :type, :severity, :lat, :lon, :ts, :delta, :mag, :jerk, :speed_kmh, :image_path)');
            $stmt->execute([
                ':user_id' => $userId,
                ':device_id' => $devicePk,
                ':type' => $type,
                ':severity' => $severity,
                ':lat' => $lat,
                ':lon' => $lon,
                ':ts' => $ts,
                ':delta' => $delta,
                ':mag' => $mag,
                ':jerk' => $jerk,
                ':speed_kmh' => $speedKmh,
                ':image_path' => $imagePath,
            ]);
        } catch (\Throwable $e) {
            Response::error('DB error: ' . $e->getMessage(), 500);
            return;
        }
        $id = (int)$pdo->lastInsertId();

        Response::json([
            'id' => $id,
            'user_id' => $userId,
            'device_id' => $devicePk,
            'type' => $type,
            'severity' => $severity,
            'lat' => $lat,
            'lon' => $lon,
            'ts' => $ts,
            'delta' => $delta,
            'mag' => $mag,
            'jerk' => $jerk,
            'speed_kmh' => $speedKmh,
            'image_path' => $imagePath,
        ], 201);
    }

    private static function ensureDevice(\PDO $pdo, string $deviceUid, $platform = null): int {
        $stmt = $pdo->prepare('SELECT id FROM devices WHERE device_uid = :uid');
        $stmt->execute([':uid' => $deviceUid]);
        $row = $stmt->fetch();
        if ($row && isset($row['id'])) return (int)$row['id'];
        $stmt = $pdo->prepare('INSERT INTO devices (device_uid, platform) VALUES (:uid, :platform)');
        $stmt->execute([':uid' => $deviceUid, ':platform' => is_string($platform) ? $platform : null]);
        return (int)$pdo->lastInsertId();
    }

    private static function saveImageBase64(string $b64, string $mime): ?string {
        $cfg = require __DIR__ . '/../../config.php';
        $uploadsCfg = $cfg['uploads'] ?? [];
        $base = rtrim($uploadsCfg['dir'] ?? ($cfg['uploads_dir'] ?? (__DIR__ . '/../../public/uploads')), '/');
        $urlPrefix = $uploadsCfg['url_prefix'] ?? '/uploads';
        $maxBytes = (int)($uploadsCfg['max_bytes'] ?? 0);
        $sub = date('Ymd');
        $dir = $base . '/' . $sub;
        if (!is_dir($dir)) {
            if (!mkdir($dir, 0775, true) && !is_dir($dir)) return null;
        }
        $data = base64_decode($b64, true);
        if ($data === false || strlen($data) < 16) return null;
        if ($maxBytes > 0 && strlen($data) > $maxBytes) return null;
        $ext = $mime === 'image/png' ? 'png' : 'jpg';
        $name = uniqid('evt_', true) . '.' . $ext;
        $path = $dir . '/' . $name;
        if (file_put_contents($path, $data) === false) return null;
        // return public path for the uploaded file
        $rel = rtrim($urlPrefix, '/') . '/' . $sub . '/' . $name;
        return $rel;
    }
}
