<?php

declare(strict_types=1);

namespace App\Dto\Demo;

use App\Dto\CarriesCookies;
use App\Dto\CookieChange;

final readonly class DemoPeople implements CarriesCookies
{
    /**
     * @param list<array{id: string, name: string, email: string}> $accounts
     * @param list<CookieChange> $cookies
     */
    public function __construct(public array $accounts, private array $cookies)
    {
    }

    public function cookies(): array
    {
        return $this->cookies;
    }
}
