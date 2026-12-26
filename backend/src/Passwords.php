<?php

declare(strict_types=1);

namespace PotholeDetection;

/** Password rules from NIST SP 800-63B-4 section 3.1.1.2 and OWASP ASVS 5.0 chapter V6. */
final class Passwords
{
    public const MIN_LENGTH = 15;
    public const MAX_LENGTH = 128;

    public static function assertAcceptable(string $password, string $email, string $name): void
    {
        if (mb_strlen($password, 'UTF-8') < self::MIN_LENGTH) {
            throw new ApiException(400, 'password_too_short', 'Password must have at least ' . self::MIN_LENGTH . ' characters');
        }
        if (self::algorithm() === PASSWORD_BCRYPT && strlen($password) > 72) {
            // bcrypt silently ignores everything after 72 bytes.
            throw new ApiException(400, 'password_too_long', 'Password must have at most 72 bytes');
        }
        $lower = mb_strtolower($password, 'UTF-8');
        $expected = [$email, mb_strtolower($name, 'UTF-8')];
        if (in_array($lower, $expected, true) || self::isCommon($lower) || count(array_unique(mb_str_split($lower))) < 3) {
            throw new ApiException(400, 'password_too_common', 'This password is too easy to guess. Choose another one.');
        }
    }

    public static function hash(string $password): string
    {
        return password_hash($password, self::algorithm());
    }

    public static function verify(string $password, ?string $hash): bool
    {
        if ($hash === null) {
            // One hash costs about as much as one check, so timing does not reveal unknown accounts.
            self::hash('no-such-account');
            return false;
        }
        return password_verify($password, $hash);
    }

    public static function needsRehash(string $password, string $hash): bool
    {
        // bcrypt only checked the first 72 bytes. Hashing the rest now could lock the owner out.
        if (strlen($password) >= 72 && password_get_info($hash)['algoName'] === 'bcrypt') {
            return false;
        }
        return password_needs_rehash($hash, self::algorithm());
    }

    private static function algorithm(): string
    {
        return defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
    }

    private static function isCommon(string $lower): bool
    {
        $list = file(__DIR__ . '/../resources/common-passwords.txt', FILE_IGNORE_NEW_LINES);
        if ($list === false) {
            throw new \RuntimeException('common-passwords.txt is missing');
        }
        return in_array($lower, $list, true);
    }
}
