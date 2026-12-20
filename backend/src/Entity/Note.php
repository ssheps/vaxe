<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'notes')]
#[ORM\Index(name: 'notes_by_locality', columns: ['locality_id', 'position', 'id'])]
#[ORM\Index(name: 'notes_locality', columns: ['locality_id'])]
#[ORM\Index(name: 'notes_original_locale', columns: ['original_locale'])]
class Note
{
    /** @var Collection<int, NoteTag> */
    #[ORM\OneToMany(targetEntity: NoteTag::class, mappedBy: 'note', cascade: ['persist'])]
    #[ORM\OrderBy(['position' => 'ASC'])]
    private Collection $tagLinks;

    /** @var non-empty-list<string> */
    #[ORM\Column(type: Types::JSONB)]
    public private(set) array $paragraphs;

    /**
     * @param array<array-key, mixed> $paragraphs
     * @param array<array-key, Tag> $tags
     */
    public function __construct(
        #[ORM\Id, ORM\Column(length: 64)]
        public private(set) string $id,
        #[ORM\ManyToOne, ORM\JoinColumn(nullable: false)]
        public private(set) Locality $locality,
        #[ORM\Column]
        public private(set) int $position,
        #[ORM\Column(length: 32)]
        public private(set) string $illustration,
        #[ORM\Column]
        public private(set) string $title,
        #[ORM\Column]
        public private(set) string $idea,
        array $paragraphs,
        array $tags,
        #[ORM\ManyToOne, ORM\JoinColumn(name: 'original_locale', referencedColumnName: 'code', nullable: false)]
        public private(set) Locale $originalLocale,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE, nullable: true)]
        public private(set) ?\DateTimeImmutable $validUntil = null,
    ) {
        if (!preg_match('/^[a-z0-9-]{1,64}$/D', $id) || !preg_match('/^[a-z0-9-]{1,32}$/D', $illustration)) {
            throw new \InvalidArgumentException('Invalid note ID or illustration key.');
        }
        if ($position < 0) {
            throw new \InvalidArgumentException('Invalid note position.');
        }
        $this->paragraphs = NoteContent::validate($title, $idea, $paragraphs);
        if (!$tags || !array_is_list($tags)) {
            throw new \InvalidArgumentException('A note needs an ordered list of tags.');
        }
        $this->tagLinks = new ArrayCollection();
        $seen = [];
        foreach ($tags as $index => $tag) {
            if (isset($seen[$tag->code])) {
                throw new \InvalidArgumentException('Duplicate note tag.');
            }
            $seen[$tag->code] = true;
            $this->tagLinks->add(new NoteTag($this, $tag, $index));
        }
    }

    /** @return non-empty-list<string> */
    public function tagCodes(): array
    {
        $codes = [];
        foreach ($this->tagLinks as $link) {
            $codes[] = $link->tag->code;
        }

        return $codes ?: throw new \UnexpectedValueException('Missing note tags.');
    }

    /** @return non-empty-list<string> */
    public function tagLabels(): array
    {
        $labels = [];
        foreach ($this->tagLinks as $link) {
            $labels[] = $link->tag->label;
        }

        return $labels ?: throw new \UnexpectedValueException('Missing note tags.');
    }
}
