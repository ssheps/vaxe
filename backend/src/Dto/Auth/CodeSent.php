<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use App\Dto\CarriesCookies;
use App\Dto\CookieChange;

/** The same answer for a new and a known address. */
final readonly class CodeSent implements CarriesCookies
{
    public string $status;

    /** @param list<CookieChange> $cookies */
    public function __construct(private array $cookies = [])
    {
        $this->status = 'sent';
    }

    public function cookies(): array
    {
        return $this->cookies;
    }
}
