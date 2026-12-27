<?php

declare(strict_types=1);

namespace App\Service\Auth;

interface SignInCodes
{
    public function sentSince(string $email, \DateTimeImmutable $since): int;

    public function add(string $email, string $hash, \DateTimeImmutable $now, \DateTimeImmutable $expiresAt): void;

    /**
     * Counts the attempt before the code is compared, so parallel guesses cannot exceed the limit.
     * Only the newest code works. Null when it is absent, expired or has no attempts left.
     */
    public function attempt(string $email, int $limit, \DateTimeImmutable $now): ?string;

    public function forget(string $email): void;
}
