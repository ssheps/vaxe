<?php

declare(strict_types=1);

namespace App\Service\Places;

use App\Dto\Places\PointName;
use App\Exception\CityNotFound;
use App\Service\CityConfigCache;

/** Words for a pin put by hand: a café, a house, or the street next to it. */
final readonly class NamePoint
{
    private const array REACH = ['place' => 15, 'house' => 20, 'street' => 150];

    public function __construct(private PlaceStore $places, private CityConfigCache $configs)
    {
    }

    /**
     * @param 'ru'|'en'|'vi' $locale
     *
     * @throws CityNotFound
     */
    public function __invoke(string $city, float $lat, float $lng, string $locale): PointName
    {
        $this->configs->find($city) ?? throw new CityNotFound();
        $found = array_column($this->places->around($city, $lat, $lng, max(self::REACH)), null, 'kind');
        foreach (self::REACH as $kind => $metres) {
            if (isset($found[$kind]) && $found[$kind]['metres'] <= $metres) {
                return new PointName(PlaceName::of($found[$kind], $locale), $kind !== 'street');
            }
        }

        return new PointName(null, false);
    }
}
