<?php

declare(strict_types=1);

namespace Vaxe\Documents\Entity;

use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'documents')]
#[ORM\UniqueConstraint(name: 'documents_slug', columns: ['slug'])]
#[ORM\Index(name: 'documents_siblings', columns: ['parent_id', 'position', 'id'])]
class Document
{
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(name: 'parent_id', onDelete: 'RESTRICT')]
    public private(set) ?Document $parent = null;

    #[ORM\Column(length: 120)]
    public private(set) string $slug;

    #[ORM\Column(length: 200)]
    public private(set) string $title;

    #[ORM\Column(type: Types::TEXT)]
    public private(set) string $body;

    #[ORM\Column(length: 32)]
    public private(set) string $type;

    #[ORM\Column(length: 16)]
    public private(set) DocumentStatus $status;

    #[ORM\Column]
    public private(set) int $position;

    #[ORM\Column]
    public private(set) int $version = 1;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    public private(set) \DateTimeImmutable $updatedAt;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE, nullable: true)]
    public private(set) ?\DateTimeImmutable $archivedAt = null;

    /** @var Collection<int, Tag> */
    #[ORM\ManyToMany(targetEntity: Tag::class)]
    #[ORM\JoinTable(name: 'document_tags')]
    #[ORM\JoinColumn(name: 'document_id', onDelete: 'CASCADE')]
    #[ORM\InverseJoinColumn(name: 'tag_code', referencedColumnName: 'code', onDelete: 'RESTRICT')]
    private Collection $tags;

    public function __construct(
        #[ORM\Id, ORM\Column(type: Types::GUID)]
        public readonly string $id,
        DocumentContent $content,
        // Not readonly: a locking read refreshes an entity that is already loaded.
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public private(set) \DateTimeImmutable $createdAt,
    ) {
        $this->tags = new ArrayCollection();
        $this->apply($content);
        $this->updatedAt = $createdAt;
    }

    public function revise(DocumentContent $content, \DateTimeImmutable $at): void
    {
        $this->apply($content);
        $this->touch($at);
    }

    public function archive(\DateTimeImmutable $at): void
    {
        $this->archivedAt = $at;
        $this->touch($at);
    }

    public function restore(\DateTimeImmutable $at): void
    {
        $this->archivedAt = null;
        $this->touch($at);
    }

    /** @return list<string> */
    public function tagCodes(): array
    {
        $codes = array_values($this->tags->map(static fn (Tag $tag): string => $tag->code)->toArray());
        sort($codes);

        return $codes;
    }

    private function apply(DocumentContent $content): void
    {
        for ($ancestor = $content->parent; $ancestor; $ancestor = $ancestor->parent) {
            if ($ancestor->id === $this->id) {
                throw new \DomainException('A document cannot be placed inside itself.');
            }
        }
        $this->parent = $content->parent;
        $this->slug = $content->slug;
        $this->title = $content->title;
        $this->body = $content->body;
        $this->type = $content->type;
        $this->status = $content->status;
        $this->position = $content->position;

        foreach ($this->tags as $tag) {
            if (!in_array($tag, $content->tags, true)) {
                $this->tags->removeElement($tag);
            }
        }
        foreach ($content->tags as $tag) {
            if (!$this->tags->contains($tag)) {
                $this->tags->add($tag);
            }
        }
    }

    private function touch(\DateTimeImmutable $at): void
    {
        ++$this->version;
        $this->updatedAt = $at;
    }
}
