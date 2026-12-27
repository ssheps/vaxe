<?php

declare(strict_types=1);

namespace App\Dto\Auth;

/** What a provider vouches for. The address is confirmed by the provider. */
final readonly class ExternalIdentity
{
    public function __construct(public string $subject, public string $email, public ?string $name)
    {
    }
}
