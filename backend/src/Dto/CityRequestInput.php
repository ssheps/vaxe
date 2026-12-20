<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class CityRequestInput
{
    public string $email;

    public function __construct(
        #[\SensitiveParameter]
        string $email,
    ) {
        $this->email = mb_strtolower(trim($email));
    }

    #[Assert\NotBlank, Assert\Length(max: 254), Assert\Email(mode: Assert\Email::VALIDATION_MODE_HTML5)]
    public function getEmail(): string
    {
        return $this->email;
    }
}
