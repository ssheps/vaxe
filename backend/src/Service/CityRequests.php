<?php

declare(strict_types=1);

namespace App\Service;

interface CityRequests
{
    /** Saves the address once per city. Returns the city ID, or null when guests cannot see the city. */
    public function add(string $citySlug, string $email, string $locale): ?int;

    public function isPrepared(int $cityId): bool;

    public function markPrepared(int $cityId, string $batchId): void;
}
