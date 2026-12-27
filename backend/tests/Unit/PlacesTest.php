<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Service\Places\PackPlaces;
use App\Service\Places\PlaceText;
use PHPUnit\Framework\Attributes\TestWith;
use PHPUnit\Framework\TestCase;

final class PlacesTest extends TestCase
{
    /** @param list<string> $words */
    #[TestWith(['144 Nguyễn Văn Linh, Đà Nẵng', ['144', 'nguyen', 'van', 'linh']])]
    #[TestWith(['Số 12 Đường Trần Phú', ['12', 'duong', 'tran', 'phu']])]
    #[TestWith(['улица Bach Dang, 80', ['bach', 'dang']])]
    #[TestWith(['  98/1 — trần   phú!', ['98/1', 'tran', 'phu']])]
    #[TestWith(['%_\\', []])]
    #[TestWith(['Мост Дракона', ['мост', 'дракона']])]
    public function testAnAddressBecomesPlainWords(string $typed, array $words): void
    {
        self::assertSame($words, PlaceText::words($typed));
    }

    public function testAStreetLosesOnlyTheWordStreet(): void
    {
        self::assertSame('Lê Lợi', PlaceText::street('Đường Lê Lợi'));
        self::assertSame('Đường 2B', PlaceText::street('Đường 2B'));
        self::assertSame('Dương Đình Nghệ', PlaceText::street('Dương Đình Nghệ'));
    }

    public function testOnlyTheUsefulPartOfOpenStreetMapIsKept(): void
    {
        $line = [['lat' => 16.0, 'lon' => 108.2], ['lat' => 16.1, 'lon' => 108.2000004]];
        $places = (new PackPlaces())([
            ['type' => 'way', 'geometry' => $line, 'tags' => ['highway' => 'primary', 'name' => 'Đường Lê Lợi']],
            ['type' => 'way', 'geometry' => $line, 'tags' => ['highway' => 'primary', 'name' => 'Lê Lợi']],
            ['type' => 'way', 'geometry' => [$line[0]], 'tags' => ['highway' => 'primary', 'name' => 'A point']],
            ['type' => 'node', 'lat' => 16.0, 'lon' => 108.2, 'tags' => ['amenity' => 'cafe', 'name' => ' Cà  phê ', 'name:en' => 'Coffee', 'addr:housenumber' => '5', 'addr:street' => 'Đường Lê Lợi', 'phone' => '1']],
            ['type' => 'way', 'center' => ['lat' => 16.0, 'lon' => 108.2], 'tags' => ['addr:housenumber' => '5', 'addr:street' => 'Lê Lợi']],
            ['type' => 'node', 'lat' => 16.0, 'lon' => 108.2, 'tags' => ['shop' => 'yes', 'name' => '???']],
            ['type' => 'relation', 'tags' => ['name' => 'Nowhere']],
            'rubbish',
        ]);

        self::assertSame([
            ['street', 'Lê Lợi', null, 2],
            ['house', '5', 'Lê Lợi', 1],
            ['place', 'Cà phê', '5 Lê Lợi', 1],
        ], array_map(static fn (array $place): array => [$place['kind'], $place['name'], $place['address'], count($place['lines'])], $places));
        self::assertSame('Coffee', $places[2]['nameEn']);
        self::assertSame([[108.2, 16.0], [108.2, 16.1]], $places[0]['lines'][0]);
    }
}
