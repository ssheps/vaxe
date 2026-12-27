<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class CallbackInput
{
    public function __construct(
        #[\SensitiveParameter]
        #[Assert\NotBlank, Assert\Length(max: 500)]
        public string $code,
        #[\SensitiveParameter]
        #[Assert\NotBlank, Assert\Length(max: 200)]
        public string $state,
    ) {
    }
}
