<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/** Replaces the whole document. The version is the one the editor has seen. */
final readonly class DocumentUpdate
{
    public function __construct(
        #[Assert\Positive]
        public int $version,
        #[Assert\Valid]
        public DocumentInput $document,
    ) {
    }
}
