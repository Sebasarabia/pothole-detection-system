<?php

declare(strict_types=1);

// For hosts without environment variables: copy to config.local.php and fill in.
// config.local.php is ignored by git. Never commit real credentials.

return [
    'db' => [
        'host' => '127.0.0.1',
        'port' => '3306',
        'name' => 'pothole_detection',
        'user' => 'CHANGE_ME',
        'pass' => 'CHANGE_ME',
    ],
];
