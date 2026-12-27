<?php

declare(strict_types=1);

namespace App\Service\Places;

/**
 * Keeps from an answer of OpenStreetMap only what the search needs. The query is in the Makefile: city-places-fetch.
 *
 * @phpstan-import-type Packed from PlaceStore
 */
final readonly class PackPlaces
{
    private const int NAME = 120;
    private const int DIGITS = 5;

    /**
     * @param iterable<mixed> $elements of the Overpass API
     *
     * @return list<Packed>
     */
    public function __invoke(iterable $elements): array
    {
        $streets = [];
        $rest = [];
        foreach ($elements as $element) {
            if (!is_array($element) || !is_array($element['tags'] ?? null)) {
                continue;
            }
            $tags = $element['tags'];
            $name = $this->text($tags, 'name');
            if (isset($tags['highway'], $element['geometry']) && $name !== null) {
                $line = $this->line($element['geometry']);
                if (count($line) > 1) {
                    $street = PlaceText::street($name);
                    if (isset($streets[$street])) {
                        $streets[$street]['lines'][] = $line;
                    } else {
                        $streets[$street] = $this->row('street', $street, $tags, null, [$line]);
                    }
                }
                continue;
            }
            $at = $this->line([$element['center'] ?? $element]);
            if (!$at) {
                continue;
            }
            $number = $this->text($tags, 'addr:housenumber');
            $road = $this->text($tags, 'addr:street');
            $road = $road === null ? null : PlaceText::street($road);
            if ($number !== null && $road !== null) {
                $rest['h '.$number.' '.$road] ??= $this->row('house', $number, [], $road, [$at]);
            }
            if ($name !== null && !isset($tags['highway'])) {
                $rest[] = $this->row('place', $name, $tags, $number !== null && $road !== null ? $number.' '.$road : $road, [$at]);
            }
        }

        return [...array_values($streets), ...array_values($rest)];
    }

    /**
     * @param array<array-key, mixed> $tags
     * @param non-empty-list<non-empty-list<array{float, float}>> $lines
     *
     * @return Packed
     */
    private function row(string $kind, string $name, array $tags, ?string $address, array $lines): array
    {
        return [
            'kind' => $kind, 'name' => $name, 'nameRu' => $this->text($tags, 'name:ru'), 'nameEn' => $this->text($tags, 'name:en'),
            'address' => $address, 'lines' => $lines,
        ];
    }

    /** @param array<array-key, mixed> $tags */
    private function text(array $tags, string $key): ?string
    {
        $text = is_string($tags[$key] ?? null) ? trim((string) preg_replace('/\s+/u', ' ', $tags[$key])) : '';

        return PlaceText::plain($text) === '' || mb_strlen($text) > self::NAME ? null : $text;
    }

    /** @return list<array{float, float}> */
    private function line(mixed $points): array
    {
        $line = [];
        foreach (is_array($points) ? $points : [] as $at) {
            if (is_array($at) && is_numeric($at['lat'] ?? null) && is_numeric($at['lon'] ?? null)) {
                $line[] = [round((float) $at['lon'], self::DIGITS), round((float) $at['lat'], self::DIGITS)];
            }
        }

        return $line;
    }
}
