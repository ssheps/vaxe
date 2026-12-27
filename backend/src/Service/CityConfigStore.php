<?php

declare(strict_types=1);

namespace App\Service;

/** @phpstan-import-type Config from BuildCityConfig */
interface CityConfigStore
{
    /**
     * Null for a city closed to guests. An open city without a config has version 0.
     * Bounds are west, south, east and north of the part where events may take place.
     *
     * @return array{timeZone: string, version: int, config: Config|null, bounds: list<float>|null}|null
     */
    public function find(string $citySlug): ?array;

    /**
     * The version grows only when the content changes. Null for a city missing from the directory.
     *
     * @param Config $config
     */
    public function save(string $citySlug, array $config): ?int;
}
