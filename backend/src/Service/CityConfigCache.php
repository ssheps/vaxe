<?php

declare(strict_types=1);

namespace App\Service;

use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;

/** @phpstan-import-type Config from BuildCityConfig */
final readonly class CityConfigCache
{
    /** Also bounds how long a closed city or a lost invalidation stays visible. */
    private const int TTL = 600;

    public function __construct(private CacheInterface $cache, private CityConfigStore $store)
    {
    }

    /** @return array{timeZone: string, version: int, config: Config|null, bounds: list<float>|null}|null */
    public function find(string $citySlug): ?array
    {
        return $this->cache->get(self::key($citySlug), function (ItemInterface $item, bool &$save) use ($citySlug): ?array {
            $item->expiresAfter(self::TTL);
            $found = $this->store->find($citySlug);
            // An unknown address must not fill the cache, and a city has to open at once.
            $save = $found !== null;

            return $found;
        });
    }

    public function forget(string $citySlug): bool
    {
        return $this->cache->delete(self::key($citySlug));
    }

    private static function key(string $citySlug): string
    {
        return 'city_config.v2.'.$citySlug;
    }
}
