<?php

declare(strict_types=1);

namespace App\Service\Events;

/**
 * Copies only what is needed to draw the picture. The place and the time of the shot, comments,
 * previews and anything appended to the file stay behind.
 */
final readonly class CleanJpeg
{
    public const int MAX_BYTES = 3_000_000;
    private const int MAX_SIDE = 1600;

    /** Null when it is not a picture we accept. */
    public function __invoke(string $bytes): ?string
    {
        if (strlen($bytes) > self::MAX_BYTES || !str_starts_with($bytes, "\xFF\xD8\xFF")) {
            return null;
        }
        $size = @getimagesizefromstring($bytes);
        if (!$size || $size[2] !== IMAGETYPE_JPEG || max($size[0], $size[1]) > self::MAX_SIDE || min($size[0], $size[1]) < 1) {
            return null;
        }

        return $this->copy($bytes);
    }

    private function copy(string $bytes): ?string
    {
        $clean = "\xFF\xD8";
        $length = strlen($bytes);
        $at = 2;
        while ($at + 4 <= $length) {
            if ($bytes[$at] !== "\xFF") {
                return null;
            }
            $marker = ord($bytes[$at + 1]);
            if ($marker === 0xFF) {
                ++$at;
                continue;
            }
            $size = ord($bytes[$at + 2]) << 8 | ord($bytes[$at + 3]);
            if ($size < 2 || $at + 2 + $size > $length) {
                return null;
            }
            $segment = substr($bytes, $at, 2 + $size);
            $at += 2 + $size;
            // APP1-APP15 and COM. APP0 stays only as the plain JFIF header.
            $extra = ($marker >= 0xE1 && $marker <= 0xEF) || $marker === 0xFE || ($marker === 0xE0 && !str_starts_with(substr($segment, 4), "JFIF\0"));
            if (!$extra) {
                $clean .= $segment;
            }
            if ($marker !== 0xDA) {
                continue;
            }
            // Drawn data lasts until a marker that is not a restart or an escaped byte.
            if (!preg_match('/\xFF[^\x00\xD0-\xD7\xFF]/s', $bytes, $found, PREG_OFFSET_CAPTURE, $at)) {
                return null;
            }
            $end = $found[0][1];
            $clean .= substr($bytes, $at, $end - $at);
            $at = $end;
            if ($bytes[$at + 1] === "\xD9") {
                return $clean."\xFF\xD9";
            }
        }

        return null;
    }
}
