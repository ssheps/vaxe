<?php

declare(strict_types=1);

namespace App\Dto\Legal;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class ConsentsInput
{
    /** @param list<ConsentInput> $consents */
    public function __construct(
        /** The language the person has read the documents in. */
        #[Assert\Choice(choices: ['ru', 'en', 'vi'])]
        public string $locale,
        #[Assert\Count(min: 1, max: 5), Assert\Valid]
        public array $consents,
    ) {
    }
}
