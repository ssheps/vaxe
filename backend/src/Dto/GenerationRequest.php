<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class GenerationRequest
{
    /** @param list<string|int> $cities */
    public function __construct(
        public string $kind,
        public array $cities,
        public ?string $country,
        public ?string $locale,
        public int $count,
        public bool $dryRun = false,
        public ?string $eventId = null,
        public ?int $briefVersion = null,
        public ?int $countryVersion = null,
        public ?int $cityVersion = null,
    ) {
        if (!in_array($kind, ['articles', 'city_view'], true) || !$cities || count($cities) > 20
            || ($country !== null && !preg_match('/^[A-Z]{2}$/D', $country))
            || ($kind === 'articles' && (!$locale || !preg_match('/^[a-z]{2}$/D', $locale) || $count < 1 || $count > 3))
            || ($kind === 'city_view' && ($count !== 1 || $locale !== null))) {
            throw new \InvalidArgumentException('invalid_arguments');
        }
        foreach ($cities as $city) {
            if ($eventId === null
                ? !is_string($city) || !trim($city) || mb_strlen($city) > 120 || preg_match('/[\p{C}*?%]/u', $city)
                : !is_int($city) || $city < 1 || $city > 2147483647) {
                throw new \InvalidArgumentException('invalid_city');
            }
        }
    }

    /** @return list<string> */
    public function slots(): array
    {
        return $this->kind === 'city_view' ? ['cover'] : array_slice(['solo', 'skill', 'social'], 0, $this->count);
    }
}
