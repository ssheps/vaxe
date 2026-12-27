<?php

declare(strict_types=1);

namespace App\Service\Events;

/** Stops random typing before other people see it. It does not judge the meaning: that is the work of moderation. */
final readonly class ReadableText
{
    public function accepts(string $text): bool
    {
        $all = mb_strlen((string) preg_replace('/\s+/u', '', $text));
        if ($all === 0) {
            return true;
        }
        $letters = (int) preg_match_all('/\p{L}/u', $text);

        return $letters >= 3
            && $letters / $all >= 0.45
            && !preg_match('/(\p{L})\1{3,}|[!?]{2,}\d|\dадин|[бвгджзйклмнпрстфхцчшщ]{6,}/iu', $text);
    }
}
