<?php

declare(strict_types=1);

namespace App\Dto\Events;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class HowInput
{
    #[Assert\Length(max: 200)]
    public string $value;

    public function __construct(
        #[Assert\Choice(choices: ['look', 'photo', 'telegram', 'whatsapp', 'link'])]
        public string $kind,
        #[\SensitiveParameter] string $value = '',
        #[Assert\Uuid]
        public ?string $photo = null,
    ) {
        $this->value = trim($value);
    }
}
