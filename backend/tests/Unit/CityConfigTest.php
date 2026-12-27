<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Exception\CityNotFound;
use App\Exception\InvalidCityConfig;
use App\Service\BuildCityConfig;
use App\Service\CityConfigCache;
use App\Service\CityConfigStore;
use App\Service\ImportCityConfig;
use App\Service\ShowCityConfig;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\Clock\MockClock;

/** @phpstan-import-type Config from BuildCityConfig */
final class CityConfigTest extends TestCase
{
    public function testEveryFileInTheRepositoryIsValid(): void
    {
        $files = glob(dirname(__DIR__, 2).'/resources/city-configs/*.json') ?: [];
        self::assertGreaterThan(2, count($files));
        foreach ($files as $file) {
            if (basename($file) !== 'common.json') {
                self::assertNotEmpty($this->build(basename($file, '.json'))['templates'], $file);
            }
        }
    }

    public function testACityAdjustsACommonTemplate(): void
    {
        $config = (new BuildCityConfig())($this->file('common'), ['places' => [], 'templates' => ['yoga' => ['time' => '06:00'], 'games' => []]]);
        self::assertSame(['yoga', 'games'], array_column($config['templates'], 'code'));
        self::assertSame('06:00', $config['templates'][0]['time']);
        self::assertSame('Го на йогу', $config['templates'][0]['title']['ru']);
        self::assertSame(['games', 'yoga'], $config['order']['morning']);
    }

    /** @param array<string, mixed> $change */
    #[DataProvider('mistakes')]
    public function testAMistakeNamesItsPlace(array $change, string $message): void
    {
        $this->expectException(InvalidCityConfig::class);
        $this->expectExceptionMessage($message);
        (new BuildCityConfig())($this->file('common'), array_replace($this->file('da-nang'), $change));
    }

    /** @return iterable<string, array{array<string, mixed>, string}> */
    public static function mistakes(): iterable
    {
        yield 'scene' => [['scene' => 'atlantis'], 'scene: unknown'];
        yield 'typo in a key' => [['plases' => []], 'city: unknown key plases'];
        yield 'missing translation' => [['templates' => ['sit' => ['title' => ['ru' => 'Го', 'en' => 'Go']]]], 'templates.sit.title.vi'];
        yield 'unknown template' => [['templates' => ['snowboard' => []]], 'templates.snowboard.icon'];
        yield 'reserved code' => [['templates' => ['own' => []]], 'templates.own: invalid code'];
        yield 'time' => [['templates' => ['sit' => ['time' => '25:00']]], 'templates.sit.time'];
        yield 'month' => [['templates' => ['sit' => ['months' => [13]]]], 'templates.sit.months'];
        yield 'coordinates' => [['places' => [['name' => ['ru' => 'а', 'en' => 'a', 'vi' => 'a'], 'lat' => 160, 'lng' => 1]]], 'places.0'];
        yield 'order' => [['order' => ['morning' => ['sit'], 'evening' => [], 'night' => []]], 'order.morning'];
    }

    public function testTheSeasonFollowsTheCalendarOfTheCity(): void
    {
        $config = $this->build('da-nang');
        $codes = function (string $now) use ($config): array {
            $shown = $this->show($this->store($config), $now)('da-nang', 'ru');
            foreach ($shown->order as $part) {
                self::assertEqualsCanonicalizing(array_column($shown->templates, 'code'), $part);
            }

            return array_column($shown->templates, 'code');
        };
        self::assertNotContains('sup', $codes('2026-12-23T10:00:00Z'));
        self::assertContains('sup', $codes('2027-04-10T10:00:00Z'));
        // 1 March has already begun in Da Nang.
        self::assertContains('sup', $codes('2027-02-28T18:00:00Z'));
        self::assertNotContains('sup', $codes('2027-08-31T18:00:00Z'));
    }

    public function testAnOpenCityWithoutAConfigIsNotAnError(): void
    {
        $shown = $this->show($this->store(null))('hue', 'en');
        self::assertSame([0, null, [], []], [$shown->version, $shown->scene, $shown->templates, $shown->places]);
    }

    public function testAClosedCityIsNotRemembered(): void
    {
        $store = $this->createMock(CityConfigStore::class);
        $store->expects(self::exactly(2))->method('find')->willReturn(null);
        $show = $this->show($store);
        foreach ([1, 2] as $_) {
            try {
                $show('hue', 'ru');
                self::fail('Expected a closed city.');
            } catch (CityNotFound) {
            }
        }
    }

    public function testTheCacheIsReadOnceAndClearedByAnImport(): void
    {
        $config = $this->build('da-nang');
        $store = $this->createMock(CityConfigStore::class);
        $store->expects(self::exactly(2))->method('find')->willReturnOnConsecutiveCalls(
            ['timeZone' => 'Asia/Ho_Chi_Minh', 'version' => 1, 'config' => $config, 'bounds' => null],
            ['timeZone' => 'Asia/Ho_Chi_Minh', 'version' => 2, 'config' => $config, 'bounds' => null],
        );
        $store->expects(self::once())->method('save')->willReturn(2);
        $cache = new CityConfigCache(new ArrayAdapter(), $store);
        $show = new ShowCityConfig($cache, new MockClock());
        self::assertSame(1, $show('da-nang', 'ru')->version);
        self::assertSame(1, $show('da-nang', 'en')->version);
        self::assertSame(['version' => 2, 'cacheCleared' => true], (new ImportCityConfig($store, $cache))('da-nang', $config));
        self::assertSame(2, $show('da-nang', 'ru')->version);
    }

    /** @param Config|null $config */
    private function store(?array $config): CityConfigStore
    {
        $store = $this->createStub(CityConfigStore::class);
        $store->method('find')->willReturn(['timeZone' => 'Asia/Ho_Chi_Minh', 'version' => $config ? 1 : 0, 'config' => $config, 'bounds' => null]);

        return $store;
    }

    private function show(CityConfigStore $store, string $now = '2026-12-23T10:00:00Z'): ShowCityConfig
    {
        return new ShowCityConfig(new CityConfigCache(new ArrayAdapter(), $store), new MockClock($now));
    }

    /** @return Config */
    private function build(string $city): array
    {
        return (new BuildCityConfig())($this->file('common'), $this->file($city));
    }

    /** @return array<array-key, mixed> */
    private function file(string $name): array
    {
        $data = json_decode((string) file_get_contents(dirname(__DIR__, 2).'/resources/city-configs/'.$name.'.json'), true, flags: JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }
}
