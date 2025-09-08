<?php

require_once __DIR__ . '/../Database.php';
require_once __DIR__ . '/../Response.php';
require_once __DIR__ . '/../Auth.php';

final class UserController {
    public static function create(): void {
        try {
            $pdo = Database::get();
        } catch (\Throwable $e) {
            Response::error('DB connection error: ' . $e->getMessage(), 500);
            return;
        }
        $raw = file_get_contents('php://input') ?: '';
        $body = json_decode($raw, true);
        if (!is_array($body)) { Response::error('Invalid JSON body', 400); return; }

        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        $name = trim((string)($body['name'] ?? ''));

        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) { Response::error('Invalid email'); return; }
        if ($password === '' || strlen($password) < 8) { Response::error('Password must be at least 8 chars'); return; }
        if ($name === '') { $name = null; }

        // Check if email exists
        try {
            $stmt = $pdo->prepare('SELECT id FROM users WHERE email = :email');
            $stmt->execute([':email' => $email]);
            if ($stmt->fetch()) { Response::error('Email already in use', 409); return; }
        } catch (\Throwable $e) {
            Response::error('DB error: ' . $e->getMessage(), 500);
            return;
        }

        // Hashing: bcrypt (authoritative) + SHA-512 (peppered) for compatibility/fingerprinting
        $cfg = require __DIR__ . '/../../config.php';
        $pepper = (string)($cfg['security']['password_pepper'] ?? '');
        $passwordBcrypt = password_hash($password, PASSWORD_BCRYPT);
        $passwordSha512 = hash('sha512', $password . $pepper);

        try {
            $stmt = $pdo->prepare('INSERT INTO users (email, name, password_bcrypt, password_sha512) VALUES (:email, :name, :bcrypt, :sha512)');
            $stmt->execute([
                ':email' => $email,
                ':name' => $name,
                ':bcrypt' => $passwordBcrypt,
                ':sha512' => $passwordSha512,
            ]);
        } catch (\Throwable $e) {
            Response::error('DB error: ' . $e->getMessage(), 500);
            return;
        }

        $id = (int)$pdo->lastInsertId();
        Response::json(['id' => $id, 'email' => $email, 'name' => $name], 201);
    }

    public static function login(): void {
        $raw = file_get_contents('php://input') ?: '';
        $body = json_decode($raw, true);
        if (!is_array($body)) { Response::error('Invalid JSON body', 400); return; }
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) { Response::error('Invalid email'); return; }
        if ($password === '') { Response::error('Password required'); return; }

        try { $pdo = Database::get(); } catch (\Throwable $e) { Response::error('DB connection error: ' . $e->getMessage(), 500); return; }
        try {
            $stmt = $pdo->prepare('SELECT id, email, name, password_bcrypt FROM users WHERE email = :email');
            $stmt->execute([':email' => $email]);
            $u = $stmt->fetch();
            if (!$u || !password_verify($password, $u['password_bcrypt'] ?? '')) { Response::error('Invalid credentials', 401); return; }
            $tok = Auth::issueToken((int)$u['id']);
            Response::json(['token' => $tok['token'], 'expires_at' => $tok['expires_at'], 'user' => ['id' => (int)$u['id'], 'email' => $u['email'], 'name' => $u['name'] ?? null]]);
        } catch (\Throwable $e) {
            Response::error('DB error: ' . $e->getMessage(), 500);
        }
    }

    public static function me(): void {
        try { $user = Auth::requireUser(); } catch (\Throwable $e) { Response::error('Unauthorized', 401); return; }
        Response::json(['user' => $user]);
    }

    public static function logout(): void {
        try { Auth::logout(); } catch (\Throwable $e) {}
        Response::json(['ok' => true]);
    }
}
