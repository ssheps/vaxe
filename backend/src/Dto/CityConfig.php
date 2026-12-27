<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class CityConfig implements ApiResult
{
    /**
     * @param list<array{code: string, icon: string, time: string, light: bool, label: string, title: string, phrases: list<string>}> $templates
     * @param array{morning: list<string>, evening: list<string>, night: list<string>} $order
     * @param list<array{name: string, lat: float, lng: float}> $places
     * @param list<array{name: string, lat: float, lng: float}> $areas rough parts of the city for the public
     * @param array{leadMinutes: int, days: int, title: int, about: int, comment: int} $limits of a simple event
     * @param list<float>|null $bounds west, south, east, north: events are held inside
     */
    public function __construct(
        public int $version,
        public ?string $scene,
        public array $templates,
        public array $order,
        public array $places,
        public array $areas,
        public array $limits,
        public ?array $bounds,
    ) {
    }
}
