<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Vaxe\Documents\Entity\DocumentStatus;

final readonly class DocumentSummary
{
    /** @param list<string> $tags */
    public function __construct(
        public string $id,
        public ?string $parentId,
        public string $slug,
        public string $title,
        public string $type,
        public DocumentStatus $status,
        public array $tags,
        public int $position,
        public int $version,
        public string $updatedAt,
        public ?string $archivedAt,
    ) {
    }
}
