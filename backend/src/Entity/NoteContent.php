<?php

declare(strict_types=1);

namespace App\Entity;

final class NoteContent
{
    /**
     * @param array<array-key, mixed> $paragraphs
     * @return non-empty-list<string>
     */
    public static function validate(string $title, string $idea, array $paragraphs): array
    {
        if (trim($title) === '' || trim($idea) === '' || mb_strlen($title) > 255 || mb_strlen($idea) > 255) {
            throw new \InvalidArgumentException('Invalid note title or invitation.');
        }
        if (!$paragraphs || !array_is_list($paragraphs)) {
            throw new \InvalidArgumentException('Expected a list of non-empty paragraphs.');
        }
        $validated = [];
        foreach ($paragraphs as $paragraph) {
            if (!is_string($paragraph) || trim($paragraph) === '') {
                throw new \InvalidArgumentException('Invalid paragraph.');
            }
            $validated[] = $paragraph;
        }

        return $validated;
    }
}
