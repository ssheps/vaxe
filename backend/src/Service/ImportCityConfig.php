<?php

declare(strict_types=1);

namespace App\Service;

use App\Exception\InvalidCityConfig;

/** @phpstan-import-type Config from BuildCityConfig */
final readonly class ImportCityConfig
{
    public function __construct(private CityConfigStore $store, private CityConfigCache $cache)
    {
    }

    /**
     * @param Config $config
     *
     * @return array{version: int, cacheCleared: bool}
     *
     * @throws InvalidCityConfig
     */
    public function __invoke(string $city, array $config): array
    {
        $version = $this->store->save($city, $config) ?? throw new InvalidCityConfig('city is missing from the directory');

        // Cleared even when nothing changed: a repeated import repairs a failed invalidation.
        return ['version' => $version, 'cacheCleared' => $this->cache->forget($city)];
    }
}
