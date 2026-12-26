<?php

declare(strict_types=1);

namespace PotholeDetection\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Runs the real API over HTTP against a real, empty MySQL database (DB_* variables). */
final class ApiTest extends TestCase
{
    private const PASSWORD = 'potholes-are-everywhere-42';

    /** @var list<resource> */
    private static array $servers = [];
    private static \PDO $pdo;
    private static string $uploads;
    private static int $port;

    public static function setUpBeforeClass(): void
    {
        $db = (string) getenv('DB_NAME');
        if (!str_ends_with($db, '_test')) {
            self::fail('DB_NAME must end in "_test": these tests delete all data');
        }
        self::$pdo = new \PDO(
            sprintf('mysql:host=%s;port=%s;dbname=%s', getenv('DB_HOST'), getenv('DB_PORT') ?: '3306', $db),
            (string) getenv('DB_USER'),
            (string) getenv('DB_PASS'),
            [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION],
        );
        self::$pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
        foreach (['events', 'sessions', 'devices', 'users', 'rate_limits'] as $table) {
            self::$pdo->exec("DROP TABLE IF EXISTS $table");
        }
        self::$pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
        self::$pdo->exec((string) file_get_contents(__DIR__ . '/../schema.sql'));

        self::$uploads = sys_get_temp_dir() . '/pothole-detection-' . bin2hex(random_bytes(4));
        mkdir(self::$uploads);
        $mlPort = self::serve(__DIR__ . '/stubs/ml.php', []);
        self::$port = self::serve(__DIR__ . '/../public/index.php', [
            'UPLOADS_DIR' => self::$uploads,
            'ML_SERVICE_URL' => "http://127.0.0.1:$mlPort",
            'CORS_ALLOWED_ORIGINS' => 'https://map.example',
        ]);
    }

    public static function tearDownAfterClass(): void
    {
        foreach (self::$servers as $server) {
            proc_terminate($server);
        }
    }

    protected function setUp(): void
    {
        self::$pdo->exec('DELETE FROM events; DELETE FROM users; DELETE FROM devices; DELETE FROM rate_limits');
    }

    public function testHealth(): void
    {
        [$status, $body, $headers] = self::call('GET', '/api/health');
        self::assertSame([200, ['status' => 'ok']], [$status, $body]);
        self::assertStringContainsString('X-Content-Type-Options: nosniff', $headers);
        self::assertStringNotContainsString('X-Powered-By', $headers);
        self::assertSame(200, self::call('GET', '/some/folder/public/index.php/api/health')[0]);
        self::assertSame(404, self::call('GET', '/api/nope')[0]);
    }

    public function testAccountLifecycle(): void
    {
        $token = $this->login();
        self::assertSame('ana@example.com', self::call('GET', '/api/me', null, $token)[1]['user']['email']);

        $stored = self::$pdo->query('SELECT token_hash FROM sessions')->fetchColumn();
        self::assertNotSame($token, $stored);
        self::assertStringNotContainsString(self::PASSWORD, (string) self::$pdo->query('SELECT password_hash FROM users')->fetchColumn());

        self::assertSame(200, self::call('POST', '/api/logout', [], $token)[0]);
        self::assertSame(401, self::call('GET', '/api/me', null, $token)[0]);
    }

    public function testExpiredSessionIsRejected(): void
    {
        $token = $this->login();
        self::$pdo->exec('UPDATE sessions SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 SECOND');
        self::assertSame(401, self::call('GET', '/api/me', null, $token)[0]);
    }

    public function testDuplicateEmailIsRejectedWhateverTheCase(): void
    {
        $this->login();
        [$status, $body] = self::call('POST', '/api/users', ['email' => 'ANA@example.com', 'password' => self::PASSWORD]);
        self::assertSame([409, 'email_in_use'], [$status, $body['code']]);
    }

    #[DataProvider('badPasswords')]
    public function testWeakPasswordsAreRejected(string $password, string $code): void
    {
        [$status, $body] = self::call('POST', '/api/users', ['email' => 'verylongname@example.com', 'password' => $password]);
        self::assertSame([400, $code], [$status, $body['code']]);
    }

    /** @return array<string, array{string, string}> */
    public static function badPasswords(): array
    {
        return [
            'short' => ['short-password', 'password_too_short'],
            'common' => ['1Q2w3e4r5t6y7u8i', 'password_too_common'],
            'repeated' => ['aaaaaaaaaaaaaaaaaaaa', 'password_too_common'],
            'same as email' => ['VeryLongName@example.com', 'password_too_common'],
            'too long' => [str_repeat('abc1', 40), 'invalid_password'],
        ];
    }

    public function testOldBcryptHashesStillWorkAndAreUpgraded(): void
    {
        self::$pdo->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
            ->execute(['old@example.com', password_hash('old-pass', PASSWORD_BCRYPT, ['cost' => 4])]);
        self::assertSame(200, self::call('POST', '/api/login', ['email' => 'old@example.com', 'password' => 'old-pass'])[0]);
        self::assertStringNotContainsString('$04$', (string) self::$pdo->query('SELECT password_hash FROM users')->fetchColumn());
    }

    public function testLongBcryptPasswordKeepsWorkingAsBefore(): void
    {
        $start = str_repeat('0123456789ab', 6);
        self::$pdo->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
            ->execute(['long@example.com', password_hash($start, PASSWORD_BCRYPT, ['cost' => 4])]);
        foreach (['-typed-more', '', '-typed-more'] as $end) {
            self::assertSame(200, self::call('POST', '/api/login', ['email' => 'long@example.com', 'password' => $start . $end])[0]);
        }
    }

    public function testLoginGivesNoHintsAndIsRateLimited(): void
    {
        $this->login();
        $wrong = self::call('POST', '/api/login', ['email' => 'ana@example.com', 'password' => 'wrong']);
        $unknown = self::call('POST', '/api/login', ['email' => 'nobody@example.com', 'password' => 'wrong']);
        self::assertSame([$wrong[0], $wrong[1]], [$unknown[0], $unknown[1]]);

        self::$pdo->exec('UPDATE rate_limits SET hits = 1000');
        [$status, , $headers] = self::call('POST', '/api/login', ['email' => 'ana@example.com', 'password' => self::PASSWORD]);
        self::assertSame(429, $status);
        self::assertStringContainsString('Retry-After:', $headers);
    }

    public function testEventNeedsHeaderToken(): void
    {
        $token = $this->login();
        self::assertSame(401, self::call('POST', '/api/events', ['lat' => 1, 'lon' => 1])[0]);
        self::assertSame(401, self::call('POST', "/api/events?token=$token", ['lat' => 1, 'lon' => 1, 'token' => $token])[0]);
    }

    public function testPublicEventsHaveNumbersAndNoIdentity(): void
    {
        $token = $this->login();
        [$status, $created] = self::call('POST', '/api/events', [
            'type' => 'auto', 'lat' => -17.7833, 'lon' => -63.1821, 'delta' => 1.6, 'device_id' => 'install-1', 'platform' => 'android',
        ], $token);
        self::assertSame(201, $status);

        [, $list] = self::call('GET', '/api/events?limit=5');
        self::assertSame([$created], $list['items']);
        self::assertSame(-17.7833, $list['items'][0]['lat']);
        self::assertArrayNotHasKey('user_id', $list['items'][0]);
        self::assertArrayNotHasKey('device_id', $list['items'][0]);
        self::assertSame($created, self::call('GET', '/api/events/' . $created['id'])[1]);
    }

    /** @param array<string, mixed> $change */
    #[DataProvider('badEvents')]
    public function testInvalidEventsAreRejected(array $change): void
    {
        $token = $this->login();
        $event = array_replace(['type' => 'manual', 'severity' => 'Leve', 'lat' => 1.0, 'lon' => 1.0], $change);
        self::assertSame(400, self::call('POST', '/api/events', $event, $token)[0]);
    }

    /** @return array<string, array{array<string, mixed>}> */
    public static function badEvents(): array
    {
        return [
            'no latitude' => [['lat' => null]],
            'latitude range' => [['lat' => 91]],
            'text longitude' => [['lon' => '1']],
            'type' => [['type' => 'other']],
            'script in severity' => [['severity' => '</script><script>alert(1)</script>']],
            'old time' => [['ts' => 1]],
            'array device' => [['device_id' => ['x']]],
            'php file as image' => [['image_base64' => base64_encode('<?php echo 1; ?>' . str_repeat('x', 99))]],
        ];
    }

    public function testPhotoIsCheckedCleanedAndServed(): void
    {
        $token = $this->login();
        $jpeg = self::jpeg(400);
        // EXIF block with a marker standing in for GPS data.
        $exif = "\xFF\xE1" . pack('n', 2 + 6 + 10) . "Exif\0\0" . 'SECRET-GPS';
        $photo = substr($jpeg, 0, 2) . $exif . substr($jpeg, 2);

        [$status, $event] = self::call('POST', '/api/events', self::report($photo), $token);
        self::assertSame([201, 'passed'], [$status, $event['verification']]);
        self::assertMatchesRegularExpression('#^/uploads/\d{8}/[a-f0-9]{32}\.jpg$#', $event['image_url']);

        $saved = (string) file_get_contents(self::$uploads . substr($event['image_url'], strlen('/uploads')));
        self::assertStringStartsWith("\xFF\xD8", $saved);
        self::assertStringNotContainsString('SECRET-GPS', $saved);
    }

    public function testSidewaysPhotoIsRotated(): void
    {
        // TIFF header, one entry: orientation (0x0112) = 6, "rotate 90 degrees".
        $tiff = "MM\0*" . pack('N', 8) . pack('n', 1) . pack('nnNnn', 0x0112, 3, 1, 6, 0) . pack('N', 0);
        $jpeg = self::jpeg(400);
        $photo = substr($jpeg, 0, 2) . "\xFF\xE1" . pack('n', 8 + strlen($tiff)) . "Exif\0\0" . $tiff . substr($jpeg, 2);
        // The stub rejects photos narrower than 400 pixels: rotated, this one is 80 wide.
        self::assertSame(422, self::call('POST', '/api/events', self::report($photo), $this->login())[0]);
    }

    public function testRejectedOrUncheckedPhotosAreNotStored(): void
    {
        $token = $this->login();
        self::assertSame(422, self::call('POST', '/api/events', self::report(self::jpeg(200)), $token)[0]);
        self::assertSame(503, self::call('POST', '/api/events', self::report(self::jpeg(100)), $token)[0]);
        self::assertSame(0, (int) self::$pdo->query('SELECT COUNT(*) FROM events')->fetchColumn());
    }

    public function testCorsAllowsOnlyConfiguredOrigins(): void
    {
        self::assertStringContainsString('Access-Control-Allow-Origin: https://map.example', self::call('GET', '/api/health', null, null, 'https://map.example')[2]);
        self::assertStringNotContainsString('Access-Control-Allow-Origin', self::call('GET', '/api/health', null, null, 'https://evil.example')[2]);
    }

    public function testErrorsDoNotLeakDetails(): void
    {
        self::$pdo->exec('RENAME TABLE events TO events_hidden');
        try {
            [$status, $body] = self::call('GET', '/api/events');
        } finally {
            self::$pdo->exec('RENAME TABLE events_hidden TO events');
        }
        self::assertSame([500, ['error' => 'Internal server error', 'code' => 'internal_error']], [$status, $body]);
    }

    private function login(): string
    {
        $account = ['email' => 'ana@example.com', 'password' => self::PASSWORD, 'name' => 'Ana'];
        self::assertSame(201, self::call('POST', '/api/users', $account)[0]);
        [$status, $body] = self::call('POST', '/api/login', $account);
        self::assertSame(200, $status);
        return $body['token'];
    }

    /** @return array<string, mixed> */
    private static function report(string $photo): array
    {
        return ['type' => 'manual', 'severity' => 'Severa', 'lat' => 1.5, 'lon' => 2.5, 'image_base64' => base64_encode($photo)];
    }

    /** @param int<1, max> $width */
    private static function jpeg(int $width): string
    {
        ob_start();
        imagejpeg(imagecreatetruecolor($width, 80));
        return (string) ob_get_clean();
    }

    /**
     * @param array<string, mixed>|null $body
     * @return array{int, array<string, mixed>, string}
     */
    private static function call(string $method, string $path, ?array $body = null, ?string $token = null, ?string $origin = null): array
    {
        $headers = array_filter([
            'Content-Type: application/json',
            $token === null ? null : "Authorization: Bearer $token",
            $origin === null ? null : "Origin: $origin",
        ]);
        $curl = curl_init('http://127.0.0.1:' . self::$port . $path);
        self::assertNotFalse($curl);
        curl_setopt_array($curl, [
            CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_TIMEOUT => 20,
        ]);
        if ($body !== null) {
            curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($body, JSON_THROW_ON_ERROR));
        }
        [$head, $json] = explode("\r\n\r\n", (string) curl_exec($curl), 2) + [1 => ''];
        return [curl_getinfo($curl, CURLINFO_RESPONSE_CODE), json_decode($json, true) ?? [], $head];
    }

    /** @param array<string, string> $env */
    private static function serve(string $script, array $env): int
    {
        $socket = stream_socket_server('tcp://127.0.0.1:0');
        self::assertNotFalse($socket);
        $port = (int) substr((string) strrchr((string) stream_socket_get_name($socket, false), ':'), 1);
        fclose($socket);
        $log = ['file', '/dev/null', 'a'];
        $process = proc_open([PHP_BINARY, '-S', "127.0.0.1:$port", $script], [1 => $log, 2 => $log], $pipes, dirname($script), $env + getenv());
        self::assertNotFalse($process);
        self::$servers[] = $process;
        for ($i = 0; $i < 100; $i++) {
            $up = @fsockopen('127.0.0.1', $port);
            if ($up !== false) {
                fclose($up);
                return $port;
            }
            usleep(50_000);
        }
        self::fail("Server for $script did not start");
    }
}
