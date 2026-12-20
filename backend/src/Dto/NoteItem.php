<?php

declare(strict_types=1);

namespace App\Dto;

use App\Entity\Note;
use App\Entity\NoteTranslation;

final readonly class NoteItem
{
    /**
     * @param non-empty-list<string> $tags
     * @param list<string> $paragraphs
     */
    private function __construct(
        public string $id,
        public string $title,
        public array $tags,
        public array $paragraphs,
        public string $idea,
        public string $illustration,
    ) {
    }

    /** @param non-empty-list<string> $tags */
    public static function fromNote(Note $note, ?NoteTranslation $translation, array $tags): self
    {
        $content = $translation ?? $note;

        return new self(
            $note->id,
            $content->title,
            $tags,
            $content->paragraphs,
            $content->idea,
            $note->illustration,
        );
    }
}
