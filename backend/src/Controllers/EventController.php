<?php

declare(strict_types=1);

namespace PotholeDetection\Controllers;

use PotholeDetection\ApiException;
use PotholeDetection\Auth;
use PotholeDetection\Config;
use PotholeDetection\Database;
use PotholeDetection\Devices;
use PotholeDetection\Photos;
use PotholeDetection\PotholeVerifier;
use PotholeDetection\RateLimiter;
use PotholeDetection\Request;
use PotholeDetection\Response;

final class EventController
{
    private const SEVERITIES = ['Leve', 'Media', 'Severa'];

    // user_id and device_id are left out on purpose: with time and place they would
    // let anyone follow a person's trips.
    private const PUBLIC_COLUMNS = 'id, type, severity, lat, lon, ts, delta, mag, jerk, speed_kmh, image_path, verification';

    public static function index(): void
    {
        $limit = self::queryInt('limit', 100, 1, 500);
        $since = self::queryInt('since_ts', 0, 0, PHP_INT_MAX);
        $stmt = Database::get()->prepare('SELECT ' . self::PUBLIC_COLUMNS . ' FROM events WHERE ts >= ? ORDER BY ts DESC LIMIT ?');
        $stmt->bindValue(1, $since, \PDO::PARAM_INT);
        $stmt->bindValue(2, $limit, \PDO::PARAM_INT);
        $stmt->execute();
        Response::json(['items' => array_map(self::present(...), $stmt->fetchAll())]);
    }

    public static function show(int $id): void
    {
        $stmt = Database::get()->prepare('SELECT ' . self::PUBLIC_COLUMNS . ' FROM events WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if ($row === false) {
            throw new ApiException(404, 'not_found', 'Not found');
        }
        Response::json(self::present($row));
    }

    public static function create(): void
    {
        $user = Auth::requireUser();
        RateLimiter::hit('event-user', (string) $user['id'], 600, 3600);

        // Base64 adds a third; the extra room is for the other fields.
        $body = Request::json((int) (Config::section('uploads')['max_bytes'] * 4 / 3) + 16384);
        $type = $body['type'] ?? 'auto';
        if (!in_array($type, ['auto', 'manual'], true)) {
            throw new ApiException(400, 'invalid_type', 'type must be "auto" or "manual"');
        }
        $severity = $body['severity'] ?? null;
        if (($type === 'manual' || $severity !== null) && !in_array($severity, self::SEVERITIES, true)) {
            throw new ApiException(400, 'invalid_severity', 'severity must be "Leve", "Media" or "Severa"');
        }
        $now = (int) (microtime(true) * 1000);
        $event = [
            'user_id' => $user['id'],
            'type' => $type,
            'severity' => $severity,
            'lat' => Request::number($body, 'lat', -90, 90, true),
            'lon' => Request::number($body, 'lon', -180, 180, true),
            // Up to 30 days late for offline reports, 10 minutes early for wrong clocks.
            'ts' => (int) (Request::number($body, 'ts', $now - 30 * 86_400_000, $now + 600_000) ?? $now),
            'delta' => Request::number($body, 'delta', 0, 10_000),
            'mag' => Request::number($body, 'mag', 0, 10_000),
            'jerk' => Request::number($body, 'jerk', 0, 1_000_000),
            'speed_kmh' => Request::number($body, 'speedKmh', 0, 500),
            'verification' => 'not_checked',
            'ml_distance' => null,
            'image_path' => null,
        ];

        $photo = $body['image_base64'] ?? null;
        if ($photo !== null) {
            if (!is_string($photo)) {
                throw new ApiException(400, 'invalid_image', 'Invalid image');
            }
            RateLimiter::hit('photo-user', (string) $user['id'], 60, 3600);
            $jpeg = Photos::clean($photo);
            $check = PotholeVerifier::check($jpeg);
            $event['verification'] = $check['verification'];
            $event['ml_distance'] = $check['distance'];
        }
        $event['device_id'] = Devices::register($body);
        if (isset($jpeg)) {
            $event['image_path'] = Photos::save($jpeg);
        }

        $pdo = Database::get();
        try {
            // Column names come from the array above, never from the request.
            $columns = array_keys($event);
            $pdo->prepare('INSERT INTO events (' . implode(', ', $columns) . ') VALUES (:' . implode(', :', $columns) . ')')->execute($event);
        } catch (\Throwable $e) {
            if ($event['image_path'] !== null) {
                Photos::delete($event['image_path']);
            }
            throw $e;
        }
        Response::json(self::present(['id' => $pdo->lastInsertId()] + $event), 201);
    }

    private static function queryInt(string $name, int $default, int $min, int $max): int
    {
        if (!isset($_GET[$name])) {
            return $default;
        }
        $value = filter_var($_GET[$name], FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
        if ($value === false) {
            throw new ApiException(400, 'invalid_' . $name, "Invalid $name");
        }
        return $value;
    }

    /**
     * MySQL returns DECIMAL values as strings; the app needs numbers.
     *
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private static function present(array $row): array
    {
        $number = static fn (mixed $v): ?float => $v === null ? null : (float) $v;
        return [
            'id' => (int) $row['id'],
            'type' => $row['type'],
            'severity' => $row['severity'],
            'lat' => $number($row['lat']),
            'lon' => $number($row['lon']),
            'ts' => (int) $row['ts'],
            'delta' => $number($row['delta']),
            'mag' => $number($row['mag']),
            'jerk' => $number($row['jerk']),
            'speed_kmh' => $number($row['speed_kmh']),
            'verification' => $row['verification'],
            'image_url' => $row['image_path'] === null ? null : Config::section('uploads')['url_prefix'] . '/' . $row['image_path'],
        ];
    }
}
