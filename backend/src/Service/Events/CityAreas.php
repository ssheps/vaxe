<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Exception\CityNotFound;
use App\Service\BuildCityConfig;
use App\Service\CityConfigCache;

/**
 * Rough parts of a city from its config: "by the sea" instead of an address.
 *
 * @phpstan-import-type Config from BuildCityConfig
 */
final readonly class CityAreas
{
    private const float FAR_KM = 6.0;
    /** The circle on the map has a radius of 600 m and is not centred on the place. */
    private const float SHIFT_KM = 0.35;
    private const float KM_IN_DEGREE = 111.32;

    public function __construct(private CityConfigCache $configs)
    {
    }

    /** @return array{timeZone: string, config: Config|null} */
    public function city(string $slug): array
    {
        $found = $this->configs->find($slug) ?? throw new CityNotFound();

        return ['timeZone' => $found['timeZone'], 'config' => $found['config']];
    }

    public function nearest(string $city, float $lat, float $lng): ?string
    {
        $best = null;
        $least = self::FAR_KM;
        foreach ($this->city($city)['config']['areas'] ?? [] as $area) {
            $distance = $this->distance($lat, $lng, $area['lat'], $area['lng']);
            if ($distance < $least) {
                [$best, $least] = [$area['code'], $distance];
            }
        }

        return $best;
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function name(string $city, ?string $code, string $locale): ?string
    {
        foreach ($this->city($city)['config']['areas'] ?? [] as $area) {
            if ($area['code'] === $code) {
                return $area['name'][$locale];
            }
        }

        return null;
    }

    /**
     * Chosen once and saved with the event: several different circles would give the place away.
     *
     * @return array{float, float}
     */
    public function blur(float $lat, float $lng): array
    {
        $angle = random_int(0, 359) * M_PI / 180;
        $shift = self::SHIFT_KM * sqrt(random_int(10, 100) / 100) / self::KM_IN_DEGREE;

        return [round($lat + $shift * sin($angle), 4), round($lng + $shift * cos($angle) / cos(deg2rad($lat)), 4)];
    }

    private function distance(float $lat, float $lng, float $toLat, float $toLng): float
    {
        return self::KM_IN_DEGREE * hypot($toLat - $lat, ($toLng - $lng) * cos(deg2rad($lat)));
    }
}
