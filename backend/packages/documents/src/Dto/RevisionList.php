<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

final readonly class RevisionList implements DocumentResult
{
    /** @param list<RevisionSummary> $items */
    public function __construct(
        public array $items,
    ) {
    }
}
