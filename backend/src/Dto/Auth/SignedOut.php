<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use App\Dto\Browser;
use App\Dto\CarriesCookies;
use App\Dto\CookieChange;

final readonly class SignedOut implements CarriesCookies
{
    public string $status;

    public function __construct()
    {
        $this->status = 'signed_out';
    }

    public function cookies(): array
    {
        return [new CookieChange(Browser::SESSION, null)];
    }
}
