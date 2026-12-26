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

    /** Takes about the same time when the account does not exist. */
    public static function verify(string $password, ?string $hash): bool
    {
        $valid = password_verify($password, $hash ?? self::hash('no-such-account'));
        return $hash !== null && $valid;
    }

    public static function needsRehash(string $hash): bool
    {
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
