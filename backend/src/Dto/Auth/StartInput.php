<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class StartInput
{
    public function __construct(
        /** A page of this site only: otherwise the sign-in could hand people over to another one. */
        #[Assert\Regex('~^/(?![/\\\\])[\x21-\x7e]{0,500}$~D')]
        public string $returnTo = '/',
    ) {
    }
}
