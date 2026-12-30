<?php

declare(strict_types=1);

namespace App\Dto\Legal;

use App\Service\Legal\LegalDocuments;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class ConsentInput
{
    public function __construct(
        #[Assert\Choice(choices: LegalDocuments::CODES)]
        public string $code,
        #[Assert\Positive]
        public int $version,
    ) {
    }
}
