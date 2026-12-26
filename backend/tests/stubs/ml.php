<?php

declare(strict_types=1);

// Stands in for the photo checker. The photo width chooses the answer.
$width = getimagesize($_FILES['file']['tmp_name'])[0] ?? 0;
if ($width === 100) {
    http_response_code(500);
    return;
}
header('Content-Type: application/json');
echo json_encode(['is_pothole' => $width >= 400, 'distance' => $width >= 400 ? 0.21 : 0.6]);
