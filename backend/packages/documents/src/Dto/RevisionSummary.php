<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

final readonly class RevisionSummary
{
    public function __construct(
        public int $version,
        public string $title,
        public bool $archived,
        public string $createdAt,
    ) {
    }
}
