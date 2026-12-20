<?php

declare(strict_types=1);

namespace Vaxe\Documents\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/** An immutable snapshot of one saved version, the current one included. */
#[ORM\Entity(readOnly: true)]
#[ORM\Table(name: 'document_revisions')]
class DocumentRevision
{
    /** @param list<string> $tags */
    private function __construct(
        #[ORM\Id, ORM\ManyToOne, ORM\JoinColumn(name: 'document_id', nullable: false, onDelete: 'CASCADE')]
        public readonly Document $document,
        #[ORM\Id, ORM\Column]
        public readonly int $version,
        #[ORM\Column(type: Types::GUID, nullable: true)]
        public readonly ?string $parentId,
        #[ORM\Column(length: 120)]
        public readonly string $slug,
        #[ORM\Column(length: 200)]
        public readonly string $title,
        #[ORM\Column(type: Types::TEXT)]
        public readonly string $body,
        #[ORM\Column(length: 32)]
        public readonly string $type,
        #[ORM\Column(length: 16)]
        public readonly DocumentStatus $status,
        #[ORM\Column(type: Types::JSONB)]
        public readonly array $tags,
        #[ORM\Column]
        public readonly bool $archived,
        #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
        public readonly \DateTimeImmutable $createdAt,
    ) {
    }

    public static function of(Document $document): self
    {
        return new self(
            $document,
            $document->version,
            $document->parent?->id,
            $document->slug,
            $document->title,
            $document->body,
            $document->type,
            $document->status,
            $document->tagCodes(),
            $document->archivedAt !== null,
            $document->updatedAt,
        );
    }
}
