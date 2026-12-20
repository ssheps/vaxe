<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Vaxe\Documents\Entity\DocumentRevision;
use Vaxe\Documents\Entity\DocumentStatus;

final readonly class RevisionDetails implements DocumentResult
{
    /** @param list<string> $tags */
    private function __construct(
        public int $version,
        public ?string $parentId,
        public string $slug,
        public string $title,
        public string $body,
        public string $type,
        public DocumentStatus $status,
        public array $tags,
        public bool $archived,
        public string $createdAt,
    ) {
    }

    public static function of(DocumentRevision $revision): self
    {
        return new self(
            $revision->version,
            $revision->parentId,
            $revision->slug,
            $revision->title,
            $revision->body,
            $revision->type,
            $revision->status,
            $revision->tags,
            $revision->archived,
            Timestamp::format($revision->createdAt),
        );
    }
}
