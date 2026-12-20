<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class SessionInput
{
    public function __construct(
        #[\SensitiveParameter]
        #[Assert\NotBlank, Assert\Length(max: 200)]
        public string $token,
    ) {
    }
}
