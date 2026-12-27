<?php

declare(strict_types=1);

namespace App\Service\Auth;

/** Keys that are given to a browser. The database keeps only their hashes. */
final readonly class Secrets
{
    public function key(): string
    {
        return bin2hex(random_bytes(32));
    }

    public function hash(#[\SensitiveParameter] string $key): string
    {
        return hash('sha256', $key);
    }
}
