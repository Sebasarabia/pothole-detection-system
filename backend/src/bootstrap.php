<?php

declare(strict_types=1);

// Small PSR-4 autoloader, so production needs no Composer install.
spl_autoload_register(static function (string $class): void {
    $prefix = 'PotholeDetection\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $file = __DIR__ . '/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

ini_set('display_errors', '0');
ini_set('log_errors', '1');
