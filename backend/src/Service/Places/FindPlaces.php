<?php

declare(strict_types=1);

namespace App\Service\Places;

use App\Dto\Places\FoundPlaces;
use App\Exception\CityNotFound;
use App\Service\CityConfigCache;

/** @phpstan-import-type Found from PlaceStore */
final readonly class FindPlaces
{
    private const int LIMIT = 7;
    /** A house further along the street says too little about the one a person looks for. */
    private const int HOUSES_AWAY = 60;

    public function __construct(private PlaceStore $places, private CityConfigCache $configs)
    {
    }

    /**
     * @param 'ru'|'en'|'vi' $locale
     *
     * @throws CityNotFound
     */
    public function __invoke(string $city, string $text, string $locale): FoundPlaces
    {
        $this->configs->find($city) ?? throw new CityNotFound();
        $words = PlaceText::words($text);
        if (!$words) {
            return new FoundPlaces([]);
        }
        $number = array_find($words, PlaceText::isNumber(...));
        $found = $this->places->search($city, $words, $number, self::LIMIT);
        $items = array_map(static fn (array $place): array => PlaceName::item($place, $locale), $found);
        // "2 Tháng 9" is a street, "144 Nguyễn Văn Linh" is a house.
        $exact = array_any($found, static fn (array $place): bool => $place['kind'] === 'street'
            || ($place['kind'] === 'house' && PlaceText::plain($place['name']) === $number));
        if ($number !== null && !$exact) {
            $guess = $this->guess($city, array_values(array_diff($words, [$number])), $number, $locale);
            if ($guess !== null) {
                array_unshift($items, $guess);
            }
        }

        return new FoundPlaces(array_slice($items, 0, self::LIMIT));
    }

    /**
     * The map does not know every house. Its street or a neighbour is a good start, the person moves the pin.
     *
     * @param list<string> $street
     * @param 'ru'|'en'|'vi' $locale
     *
     * @return array{kind: string, name: string, detail: string|null, lat: float, lng: float, exact: bool}|null
     */
    private function guess(string $city, array $street, string $number, string $locale): ?array
    {
        if (!$street) {
            return null;
        }
        $near = $this->places->neighbour($city, $street, (int) ltrim($number, 'k'), self::HOUSES_AWAY);
        $name = $near['address'] ?? null;
        if ($near === null) {
            $near = $this->places->search($city, $street, null, 1)[0] ?? null;
            $name = $near !== null && $near['kind'] === 'street' ? $near['name'] : null;
        }

        return $near === null || $name === null ? null : [
            ...PlaceName::item($near, $locale),
            'kind' => 'house',
            'name' => mb_strtoupper($number).' '.$name,
            'exact' => false,
        ];
    }
}
