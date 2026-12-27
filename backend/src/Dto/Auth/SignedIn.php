<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use App\Dto\Account;
use App\Dto\Browser;
use App\Dto\CarriesCookies;
use App\Dto\CookieChange;

/** The key of the session goes to an HttpOnly cookie and never to the body. */
final readonly class SignedIn implements CarriesCookies
{
    public string $status;
    public bool $named;

    public function __construct(
        #[\SensitiveParameter] private string $token,
        private int $expiresAt,
        Account $account,
        /** Where the person was before they left for the provider. */
        public ?string $returnTo = null,
    ) {
        $this->status = 'signed_in';
        $this->named = $account->name !== null;
    }

    public function cookies(): array
    {
        return [
            new CookieChange(Browser::SESSION, $this->token, $this->expiresAt),
            new CookieChange(Browser::SIGN_IN, null),
        ];
    }
}
