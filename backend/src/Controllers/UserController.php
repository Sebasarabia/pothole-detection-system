<?php

declare(strict_types=1);

namespace PotholeDetection\Controllers;

use PotholeDetection\ApiException;
use PotholeDetection\Auth;
use PotholeDetection\Database;
use PotholeDetection\Devices;
use PotholeDetection\Passwords;
use PotholeDetection\RateLimiter;
use PotholeDetection\Request;
use PotholeDetection\Response;

final class UserController
{
    public static function create(): void
    {
        $body = Request::json();
        $email = self::email($body);
        $name = trim(Request::string($body, 'name', 100));
        $password = Request::string($body, 'password', Passwords::MAX_LENGTH);

        RateLimiter::hit('register-ip', Request::clientIp(), 10, 3600);
        Passwords::assertAcceptable($password, $email, $name);

        $pdo = Database::get();
        try {
            $pdo->prepare('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)')
                ->execute([$email, $name === '' ? null : $name, Passwords::hash($password)]);
        } catch (\PDOException $e) {
            if (($e->errorInfo[1] ?? null) === 1062) {
                throw new ApiException(409, 'email_in_use', 'Email already in use');
            }
            throw $e;
        }
        Response::json(['id' => (int) $pdo->lastInsertId(), 'email' => $email, 'name' => $name === '' ? null : $name], 201);
    }

    public static function login(): void
    {
        $body = Request::json();
        $email = self::email($body);
        $password = Request::string($body, 'password', Passwords::MAX_LENGTH);

        // Counted before the password check, so parallel guesses cannot slip through.
        RateLimiter::hit('login-ip', Request::clientIp(), 30, 900);
        RateLimiter::hit('login-account', $email, 50, 3600);

        $pdo = Database::get();
        $stmt = $pdo->prepare('SELECT id, email, name, password_hash FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        if (!Passwords::verify($password, $user === false ? null : $user['password_hash'])) {
            throw new ApiException(401, 'invalid_credentials', 'Invalid credentials');
        }
        if (Passwords::needsRehash($password, $user['password_hash'])) {
            $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([Passwords::hash($password), $user['id']]);
        }
        Devices::register($body);
        Response::json(Auth::issueToken((int) $user['id']) + [
            'user' => ['id' => (int) $user['id'], 'email' => $user['email'], 'name' => $user['name']],
        ]);
    }

    public static function me(): void
    {
        Response::json(['user' => Auth::requireUser()]);
    }

    public static function logout(): void
    {
        Auth::logout();
        Response::json(['ok' => true]);
    }

    /** @param array<string, mixed> $body */
    private static function email(array $body): string
    {
        $email = mb_strtolower(trim(Request::string($body, 'email', 254)), 'UTF-8');
        if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            throw new ApiException(400, 'invalid_email', 'Invalid email');
        }
        return $email;
    }
}
