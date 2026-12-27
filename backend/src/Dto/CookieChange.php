<?php

declare(strict_types=1);

namespace App\Dto;

/** A null value removes the cookie. */
final readonly class CookieChange
{
    public function __construct(
        public string $name,
        #[\SensitiveParameter] public ?string $value,
        public int $expiresAt = 0,
        public string $path = '/api/',
    ) {
    }
}
