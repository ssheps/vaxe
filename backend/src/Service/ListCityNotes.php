<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\CityNotes;
use App\Dto\LocalizedNoteItem;
use App\Dto\LocalizedNotes;
use App\Dto\NoteItem;
use App\Entity\Note;
use App\Exception\CityNotFound;
use Symfony\Contracts\Translation\TranslatorInterface;

final readonly class ListCityNotes
{
    private const int PREVIEW_SIZE = 3;

    public function __construct(private CityNotesReader $reader, private TranslatorInterface $translator)
    {
    }

    /** @throws CityNotFound */
    public function __invoke(string $slug): CityNotes
    {
        $notes = $this->preview($slug, true);
        $translations = $this->translations($notes, 'ru');

        return new CityNotes(array_map(
            fn (Note $note): NoteItem => NoteItem::fromNote($note, $translations[$note->id] ?? null, $this->labels($note)),
            $notes,
        ));
    }

    /** @throws CityNotFound */
    public function localized(string $slug, string $locale): LocalizedNotes
    {
        $notes = $this->preview($slug);
        $translations = $this->translations($notes, $locale);
        $items = [];
        foreach ($notes as $note) {
            $items[] = LocalizedNoteItem::fromNote($note, $translations[$note->id] ?? null);
        }

        return new LocalizedNotes($items);
    }

    /**
     * @param list<Note> $notes
     * @return array<string, \App\Entity\NoteTranslation>
     */
    private function translations(array $notes, string $locale): array
    {
        $missing = array_values(array_filter($notes, static fn (Note $note): bool => $note->originalLocale->code !== $locale));

        return $missing ? $this->reader->translations($missing, $locale) : [];
    }

    /** @return non-empty-list<string> */
    private function labels(Note $note): array
    {
        $labels = $note->tagLabels();
        foreach ($note->tagCodes() as $index => $code) {
            $key = 'labels.'.$code;
            $text = $this->translator->trans($key, [], 'web', 'ru');
            if ($text !== $key) {
                $labels[$index] = $text;
            }
        }

        return array_values($labels);
    }

    /** @return list<Note> */
    private function preview(string $slug, bool $requireRussian = false): array
    {
        return $this->reader->findByCity($slug, self::PREVIEW_SIZE, $requireRussian) ?? throw new CityNotFound();
    }
}
