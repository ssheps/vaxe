<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use App\Dto\Browser;
use App\Dto\CarriesCookies;
use App\Dto\CookieChange;

final readonly class ProviderRedirect implements CarriesCookies
{
    public function __construct(public string $url, #[\SensitiveParameter] private string $signIn, private int $expiresAt)
    {
    }

    public function cookies(): array
    {
        return [new CookieChange(Browser::SIGN_IN, $this->signIn, $this->expiresAt)];
    }
}
