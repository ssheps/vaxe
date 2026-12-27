<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\AdminCities;
use App\Dto\AdminCityConfig;
use App\Exception\CityNotFound;
use Psr\Clock\ClockInterface;

final readonly class BrowseCityConfigs
{
    public function __construct(private CityConfigCatalog $catalog, private ClockInterface $clock)
    {
    }

    public function list(): AdminCities
    {
        return new AdminCities($this->catalog->all());
    }

    /** @throws CityNotFound */
    public function show(string $city): AdminCityConfig
    {
        $found = $this->catalog->get($city) ?? throw new CityNotFound();
        $now = $this->clock->now()->setTimezone(new \DateTimeZone($found['timeZone'] ?? 'UTC'));

        return new AdminCityConfig(...$found, month: (int) $now->format('n'));
    }
}
