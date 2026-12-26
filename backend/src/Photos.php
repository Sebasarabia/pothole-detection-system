<?php

declare(strict_types=1);

namespace PotholeDetection;

final class Photos
{
    private const MAX_PIXELS = 24_000_000;
    private const MAX_SIDE = 1600;

    /** Decodes, downsizes and re-encodes a photo. This removes EXIF data such as GPS and any hidden payload. */
    public static function clean(string $base64): string
    {
        $data = base64_decode($base64, true);
        if ($data === false || $data === '' || strlen($data) > Config::section('uploads')['max_bytes']) {
            throw new ApiException(400, 'invalid_image', 'Invalid or too large image');
        }
        $info = @getimagesizefromstring($data);
        if ($info === false || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG], true) || $info[0] * $info[1] > self::MAX_PIXELS) {
            throw new ApiException(400, 'invalid_image', 'Image must be a JPEG or PNG of at most 24 megapixels');
        }
        $image = @imagecreatefromstring($data);
        if ($image === false) {
            throw new ApiException(400, 'invalid_image', 'Image could not be read');
        }
        // Re-encoding drops the EXIF rotation note, so apply it to the pixels first.
        $exif = $info[2] === IMAGETYPE_JPEG ? @exif_read_data('data://image/jpeg;base64,' . base64_encode($data)) : false;
        $angle = [3 => 180, 6 => -90, 8 => 90][$exif['Orientation'] ?? 1] ?? 0;
        if ($angle !== 0) {
            $image = imagerotate($image, $angle, 0);
            if ($image === false) {
                throw new \RuntimeException('Could not rotate image');
            }
        }
        $width = imagesx($image);
        $height = imagesy($image);
        $scale = min(1, self::MAX_SIDE / max($width, $height));
        if ($scale < 1) {
            $image = imagescale($image, max(1, (int) round($width * $scale)), max(1, (int) round($height * $scale)));
            if ($image === false) {
                throw new \RuntimeException('Could not resize image');
            }
        }
        ob_start();
        $ok = imagejpeg($image, null, 85);
        $jpeg = (string) ob_get_clean();
        if (!$ok || $jpeg === '') {
            throw new \RuntimeException('Could not encode image');
        }
        return $jpeg;
    }

    /** @return string path relative to the uploads folder */
    public static function save(string $jpeg): string
    {
        $folder = gmdate('Ymd');
        $dir = self::root() . '/' . $folder;
        if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
            throw new \RuntimeException('Could not create the upload folder');
        }
        $path = $folder . '/' . bin2hex(random_bytes(16)) . '.jpg';
        if (file_put_contents(self::root() . '/' . $path, $jpeg) === false) {
            throw new \RuntimeException('Could not save the image');
        }
        return $path;
    }

    public static function delete(string $path): void
    {
        @unlink(self::root() . '/' . $path);
    }

    private static function root(): string
    {
        return rtrim((string) Config::section('uploads')['dir'], '/');
    }
}
