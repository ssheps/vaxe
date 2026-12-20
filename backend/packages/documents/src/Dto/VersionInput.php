<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class VersionInput
{
    public function __construct(
        #[Assert\Positive]
        public int $version,
    ) {
    }
}
