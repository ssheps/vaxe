<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class CodeInput
{
    #[Assert\NotBlank, Assert\Length(max: 254), Assert\Email(mode: Assert\Email::VALIDATION_MODE_HTML5)]
    public string $email;

    public function __construct(
        #[\SensitiveParameter] string $email,
        #[\SensitiveParameter]
        #[Assert\Regex('/^\d{6}$/D')]
        public string $code,
    ) {
        $this->email = mb_strtolower(trim($email));
    }
}
