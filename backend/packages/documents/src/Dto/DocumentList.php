<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

final readonly class DocumentList implements DocumentResult
{
    /** @param list<DocumentSummary> $items */
    public function __construct(
        public array $items,
        public int $total,
    ) {
    }
}
