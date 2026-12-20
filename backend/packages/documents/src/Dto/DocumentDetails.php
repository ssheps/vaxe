<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Vaxe\Documents\Entity\Document;
use Vaxe\Documents\Entity\DocumentStatus;

final readonly class DocumentDetails implements DocumentResult
{
    /** @param list<string> $tags */
    private function __construct(
        public string $id,
        public ?string $parentId,
        public string $slug,
        public string $title,
        public string $body,
        public string $type,
        public DocumentStatus $status,
        public array $tags,
        public int $position,
        public int $version,
        public string $createdAt,
        public string $updatedAt,
        public ?string $archivedAt,
    ) {
    }

    public static function of(Document $document): self
    {
        return new self(
            $document->id,
            $document->parent?->id,
            $document->slug,
            $document->title,
            $document->body,
            $document->type,
            $document->status,
            $document->tagCodes(),
            $document->position,
            $document->version,
            Timestamp::format($document->createdAt),
            Timestamp::format($document->updatedAt),
            $document->archivedAt ? Timestamp::format($document->archivedAt) : null,
        );
    }
}
