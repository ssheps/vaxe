<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class TextQuery
{
    public function __construct(
        #[Assert\Length(max: 200)]
        public string $q = '',
    ) {
    }
}
