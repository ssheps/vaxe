<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

final readonly class TagList implements DocumentResult
{
    /** @param list<TagUsage> $items */
    public function __construct(
        public array $items,
    ) {
    }
}
