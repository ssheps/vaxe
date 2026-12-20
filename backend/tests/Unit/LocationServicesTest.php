<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Dto\LocationQuery;
use App\Exception\LocationError;
use App\Service\ListSupportedLocations;
use App\Service\LocationDirectory;
use App\Service\ResolveLocation;
use App\Service\SunTimes;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;

final class LocationServicesTest extends TestCase
{
    public function testInvalidMeasurementsNeverReachPostgis(): void
    {
        $directory = $this->createMock(LocationDirectory::class);
        $directory->expects(self::never())->method('visible');
        $clock = new MockClock('2026-12-20T10:00:00Z');
        $resolve = new ResolveLocation($directory, $clock, new SunTimes());
        $old = LocationQuery::browser(0, 0, 15, $clock->now()->modify('-121 seconds'));
        self::assertSame('stale_position', $resolve($old, 'en')->reason);
        $rough = LocationQuery::browser(0, 0, 1501, $clock->now());
        self::assertSame('low_accuracy', $resolve($rough, 'ru')->reason);
        $this->expectException(LocationError::class);
        $resolve(LocationQuery::browser(0, 0, 1, $clock->now()->modify('+31 seconds')), 'ru');
    }

    public function testUnsupportedIsDistinctFromAnOutage(): void
    {
        $directory = $this->createStub(LocationDirectory::class);
        $directory->method('visible')->willReturn([], []);
        self::assertSame([], (new ListSupportedLocations($directory))('ru')->countries);
        $result = (new ResolveLocation($directory, new MockClock(), new SunTimes()))(LocationQuery::manual(1), 'en');
        self::assertSame('city_unavailable', $result->reason);
        self::assertNull($result->city);
        $down = $this->createStub(LocationDirectory::class);
        $down->method('visible')->willThrowException(new LocationError('location_unavailable', 503));
        $this->expectException(LocationError::class);
        (new ListSupportedLocations($down))('vi');
    }
}
