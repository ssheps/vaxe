<?php

declare(strict_types=1);

namespace App\Dto\Demo;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class DemoConsent
{
    public function __construct(
        #[Assert\Regex('/^[0-9a-f]{64}$/D')]
        public string $state,
        /** An empty value means one more person. */
        #[Assert\Uuid]
        public ?string $account = null,
        public bool $hideEmail = false,
    ) {
    }
}
