<?php

declare(strict_types=1);

namespace App\Service\Legal;

interface ConsentStore
{
    /** @return list<array{code: string, version: int}> consents that have not been revoked */
    public function active(string $accountId): array;

    /** A repeated consent changes nothing. */
    public function add(string $accountId, string $code, int $version, string $locale, \DateTimeImmutable $now): void;
}
