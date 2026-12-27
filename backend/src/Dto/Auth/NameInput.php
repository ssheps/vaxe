<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class NameInput
{
    #[Assert\Length(min: 2, max: 40), Assert\Regex('/^[\p{L}\p{M}][\p{L}\p{M}\p{N} .\'’-]*$/uD')]
    public string $name;

    public function __construct(string $name)
    {
        $this->name = trim($name);
    }
}
