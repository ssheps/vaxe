<?php

declare(strict_types=1);

namespace App\Dto;

use App\Entity\Note;
use App\Entity\NoteTranslation;

final readonly class LocalizedNoteItem
{
    /**
     * @param non-empty-list<string> $tags Stable codes in display order.
     * @param non-empty-list<string> $paragraphs
     */
    private function __construct(
        public string $id,
        public string $locale,
        public string $title,
        public array $tags,
        public array $paragraphs,
        public string $idea,
        public string $illustration,
    ) {
    }

    public static function fromNote(Note $note, ?NoteTranslation $translation): self
    {
        $content = $translation ?? $note;

        return new self(
            $note->id,
            $translation->locale->code ?? $note->originalLocale->code,
            $content->title,
            $note->tagCodes(),
            $content->paragraphs,
            $content->idea,
            $note->illustration,
        );
    }
}
