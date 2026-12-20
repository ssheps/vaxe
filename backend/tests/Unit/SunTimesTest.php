<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Service\SunTimes;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class SunTimesTest extends TestCase
{
    /** @return iterable<string, array{float, float, string, string, string, non-empty-string, non-empty-string}> */
    public static function days(): iterable
    {
        $daNang = [16.0678, 108.2208, 'Asia/Ho_Chi_Minh'];
        yield 'Da Nang just after local midnight' => [...$daNang, '2026-12-19T17:00:01Z', '2026-12-20', '2026-12-20T06:09', '2026-12-20T17:19'];
        yield 'Da Nang just before local midnight' => [...$daNang, '2026-12-20T16:59:59Z', '2026-12-20', '2026-12-20T06:09', '2026-12-20T17:19'];
        yield 'Auckland is a day ahead of UTC' => [-36.8485, 174.7633, 'Pacific/Auckland', '2026-12-19T12:00:00Z', '2026-12-20', '2026-12-20T05:5', '2026-12-20T20:3'];
        yield 'Kiritimati, UTC+14' => [1.87, -157.43, 'Pacific/Kiritimati', '2026-12-20T09:00:00Z', '2026-12-20', '2026-12-20T06:', '2026-12-20T18:'];
        yield 'Reykjavik sunset after midnight' => [64.1466, -21.9426, 'Atlantic/Reykjavik', '2026-06-21T12:00:00Z', '2026-06-21', '2026-06-21T02:5', '2026-06-22T00:0'];
    }

    /**
     * @param non-empty-string $sunrise
     * @param non-empty-string $sunset
     */
    #[DataProvider('days')]
    public function testLocalDay(float $lat, float $lon, string $zone, string $now, string $date, string $sunrise, string $sunset): void
    {
        $sun = (new SunTimes())->today($lat, $lon, $zone, new \DateTimeImmutable($now));
        self::assertSame($date, $sun->date);
        self::assertSame('normal', $sun->status);
        self::assertStringStartsWith($sunrise, (string) $sun->sunrise);
        self::assertStringStartsWith($sunset, (string) $sun->sunset);
    }

    public function testPolarDayAndNightHaveNoTimes(): void
    {
        foreach (['2026-12-20' => 'polar_night', '2026-06-21' => 'polar_day'] as $date => $status) {
            $sun = (new SunTimes())->today(69.6492, 18.9553, 'Europe/Oslo', new \DateTimeImmutable($date.'T12:00:00Z'));
            self::assertSame([$status, null, null], [$sun->status, $sun->sunrise, $sun->sunset]);
        }
    }

    public function testTwilightSurroundsTheDayAndIsAbsentInWhiteNights(): void
    {
        $times = new SunTimes();
        $daNang = $times->today(16.0678, 108.2208, 'Asia/Ho_Chi_Minh', new \DateTimeImmutable('2026-12-20T05:00:00Z'));
        self::assertStringStartsWith('2026-12-20T05:45', (string) $daNang->dawn);
        self::assertStringStartsWith('2026-12-20T17:43', (string) $daNang->dusk);
        $reykjavik = $times->today(64.1466, -21.9426, 'Atlantic/Reykjavik', new \DateTimeImmutable('2026-06-21T12:00:00Z'));
        self::assertSame([null, null], [$reykjavik->dawn, $reykjavik->dusk]);
    }
}
