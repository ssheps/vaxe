<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Vaxe\Documents\Entity\DocumentStatus;

final readonly class SearchHit
{
    public function __construct(
        public string $slug,
        public string $title,
        public DocumentStatus $status,
        public string $excerpt,
    ) {
    }
}
