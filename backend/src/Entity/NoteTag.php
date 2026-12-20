<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'note_tags')]
#[ORM\UniqueConstraint(name: 'note_tag_order', columns: ['note_id', 'position'])]
#[ORM\Index(name: 'note_tags_note', columns: ['note_id'])]
#[ORM\Index(name: 'note_tags_tag', columns: ['tag_code'])]
class NoteTag
{
    public function __construct(
        #[ORM\Id, ORM\ManyToOne(inversedBy: 'tagLinks'), ORM\JoinColumn(onDelete: 'CASCADE')]
        public private(set) Note $note,
        #[ORM\Id, ORM\ManyToOne, ORM\JoinColumn(name: 'tag_code', referencedColumnName: 'code')]
        public private(set) Tag $tag,
        #[ORM\Column]
        public private(set) int $position,
    ) {
        if ($position < 0) {
            throw new \InvalidArgumentException('Tag position cannot be negative.');
        }
    }
}
