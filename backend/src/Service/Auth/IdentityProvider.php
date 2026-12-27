<?php

declare(strict_types=1);

namespace App\Service\Auth;

use App\Dto\Auth\ExternalIdentity;

/** Google and Apple stand behind it. The demo is the only implementation so far. */
interface IdentityProvider
{
    public const array NAMES = ['google', 'apple'];

    public function enabled(): bool;

    /** The page of the provider where the person agrees to sign in. */
    public function url(string $provider, string $state): string;

    /** A code works once. */
    public function exchange(string $provider, #[\SensitiveParameter] string $code): ?ExternalIdentity;
}
