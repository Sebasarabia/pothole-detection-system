<?php

declare(strict_types=1);

namespace PotholeDetection;

/** An error whose message is safe to show to the client. */
final class ApiException extends \RuntimeException
{
    public function __construct(
        public readonly int $status,
        public readonly string $errorCode,
        string $message,
    ) {
        parent::__construct($message);
    }
}
