<?php

declare(strict_types=1);

namespace App\Service\Places;

/** @phpstan-import-type Found from PlaceStore */
final readonly class PlaceName
{
    /**
     * @param Found $place
     * @param 'ru'|'en'|'vi' $locale
     */
    public static function of(array $place, string $locale): string
    {
        if ($place['kind'] === 'house') {
            return $place['name'].' '.$place['address'];
        }

        return match ($locale) {
            'ru' => $place['nameRu'] ?? $place['name'],
            'en' => $place['nameEn'] ?? $place['name'],
            'vi' => $place['name'],
        };
    }

    /**
     * @param Found $place
     * @param 'ru'|'en'|'vi' $locale
     *
     * @return array{kind: string, name: string, detail: string|null, lat: float, lng: float, exact: bool}
     */
    public static function item(array $place, string $locale): array
    {
        return [
            'kind' => $place['kind'],
            'name' => self::of($place, $locale),
            'detail' => $place['kind'] === 'place' ? $place['address'] : null,
            'lat' => $place['lat'],
            'lng' => $place['lng'],
            'exact' => true,
        ];
    }
}
