<?php

declare(strict_types=1);

namespace App\Service;

/**
 * For editors: closed cities are here too, and nothing comes from the cache.
 *
 * @phpstan-import-type Config from BuildCityConfig
 */
interface CityConfigCatalog
{
    /** @return list<array{slug: string, name: string, open: bool, version: int}> */
    public function all(): array;

    /** @return array{slug: string, name: string, country: string, timeZone: string|null, open: bool, version: int, updatedAt: string|null, config: Config|null}|null */
    public function get(string $citySlug): ?array;
}
