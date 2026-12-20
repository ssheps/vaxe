<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'note_translations')]
#[ORM\Index(name: 'translation_note', columns: ['note_id'])]
#[ORM\Index(name: 'translation_locale', columns: ['locale'])]
class NoteTranslation
{
    /** @var non-empty-list<string> */
    #[ORM\Column(type: Types::JSONB)]
    public private(set) array $paragraphs;

    /** @param array<array-key, mixed> $paragraphs */
    public function __construct(
        #[ORM\Id, ORM\ManyToOne, ORM\JoinColumn(onDelete: 'CASCADE')]
        public private(set) Note $note,
        #[ORM\Id, ORM\ManyToOne, ORM\JoinColumn(name: 'locale', referencedColumnName: 'code', nullable: false)]
        public private(set) Locale $locale,
        #[ORM\Column]
        public private(set) string $title,
        #[ORM\Column]
        public private(set) string $idea,
        array $paragraphs,
    ) {
        if ($locale->code === $note->originalLocale->code) {
            throw new \InvalidArgumentException('Expected a translation language.');
        }
        $this->paragraphs = NoteContent::validate($title, $idea, $paragraphs);
    }
}
