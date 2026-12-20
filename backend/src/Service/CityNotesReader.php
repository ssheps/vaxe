<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Note;
use App\Entity\NoteTranslation;

interface CityNotesReader
{
    /**
     * @param positive-int $limit
     * @return list<Note>|null Null means that the locality does not exist.
     */
    public function findByCity(string $slug, int $limit, bool $requireRussian = false): ?array;

    /**
     * @param non-empty-list<Note> $notes
     * @return array<string, NoteTranslation>
     */
    public function translations(array $notes, string $locale): array;
}
