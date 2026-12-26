<?php

declare(strict_types=1);

namespace PotholeDetection;

/** Client for the optional photo checker in /ml. */
final class PotholeVerifier
{
    /** @return array{verification: string, distance: ?float} */
    public static function check(string $jpeg): array
    {
        $ml = Config::section('ml');
        if ($ml['url'] === '') {
            return ['verification' => 'not_checked', 'distance' => null];
        }
        $curl = curl_init($ml['url'] . '/predict');
        if ($curl === false) {
            throw new \RuntimeException('Could not start the photo check');
        }
        curl_setopt_array($curl, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => ['file' => new \CURLStringFile($jpeg, 'photo.jpg', 'image/jpeg')],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 3,
            CURLOPT_TIMEOUT => $ml['timeout_seconds'],
            CURLOPT_PROTOCOLS_STR => 'http,https',
        ]);
        $response = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        $result = is_string($response) ? json_decode($response, true) : null;

        if ($status !== 200 || !is_array($result) || !is_bool($result['is_pothole'] ?? null) || !is_numeric($result['distance'] ?? null)) {
            error_log("Photo check failed: HTTP $status " . curl_error($curl));
            throw new ApiException(503, 'verification_unavailable', 'The photo could not be checked. Try again later.');
        }
        if (!$result['is_pothole']) {
            throw new ApiException(422, 'not_a_pothole', 'The photo does not look like a pothole');
        }
        return ['verification' => 'passed', 'distance' => (float) $result['distance']];
    }
}
