<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class Account
{
    public function __construct(
        public string $id,
        public ?string $name,
        public string $email,
        /** @var 'ru'|'en'|'vi' */
        public string $locale,
    ) {
    }
}
