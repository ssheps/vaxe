<?php

declare(strict_types=1);

namespace App\Service\Places;

/**
 * @phpstan-type Found array{kind: string, name: string, nameRu: string|null, nameEn: string|null, address: string|null, lat: float, lng: float}
 * @phpstan-type Around array{kind: string, name: string, nameRu: string|null, nameEn: string|null, address: string|null, lat: float, lng: float, metres: float}
 * @phpstan-type Packed array{kind: string, name: string, nameRu: string|null, nameEn: string|null, address: string|null, lines: non-empty-list<non-empty-list<array{float, float}>>}
 */
interface PlaceStore
{
    /**
     * Every word has to start a word of the place. Houses are only for a query with a number.
     *
     * @param non-empty-list<string> $words
     *
     * @return list<Found>
     */
    public function search(string $city, array $words, ?string $number, int $limit): array;

    /**
     * The house of the street with the closest number.
     *
     * @param non-empty-list<string> $words of the street
     *
     * @return Found|null
     */
    public function neighbour(string $city, array $words, int $number, int $range): ?array;

    /**
     * The nearest street, house and place around the point.
     *
     * @return list<Around>
     */
    public function around(string $city, float $lat, float $lng, int $metres): array;

    /**
     * Replaces everything the city had. Null for a city missing from the directory.
     *
     * @param iterable<Packed> $places
     */
    public function replace(string $city, iterable $places): ?int;
}
