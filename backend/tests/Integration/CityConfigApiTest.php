<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\DataFixtures\AppFixtures;
use App\Repository\PostgresCityConfigs;
use App\Service\BuildCityConfig;
use App\Service\CityConfigCache;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\HttpKernelInterface;

final class CityConfigApiTest extends KernelTestCase
{
    private HttpKernelInterface $app;
    private EntityManagerInterface $em;

    protected function setUp(): void
    {
        $this->app = self::bootKernel();
        $manager = self::getContainer()->get(EntityManagerInterface::class);
        self::assertInstanceOf(EntityManagerInterface::class, $manager);
        $this->em = $manager;
        $this->em->getConnection()->beginTransaction();
        (new AppFixtures())->load($this->em);
        $this->forget();
    }

    protected function tearDown(): void
    {
        if ($this->em->getConnection()->isTransactionActive()) {
            $this->em->getConnection()->rollBack();
        }
        $this->forget();
        parent::tearDown();
    }

    private function forget(): void
    {
        $cache = self::getContainer()->get(CityConfigCache::class);
        self::assertInstanceOf(CityConfigCache::class, $cache);
        self::assertTrue($cache->forget('da-nang'));
    }

    /** @return array<string, mixed> */
    private function show(string $locale = 'ru', int $status = 200): array
    {
        $response = $this->app->handle(Request::create('/api/v2/'.$locale.'/cities/da-nang/config'));
        self::assertSame($status, $response->getStatusCode(), (string) $response->getContent());

        return json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    public function testAStoredConfigReachesTheGuestInOneLanguage(): void
    {
        $files = array_map(
            static fn (string $name): array => json_decode((string) file_get_contents(dirname(__DIR__, 2).'/resources/city-configs/'.$name.'.json'), true, flags: JSON_THROW_ON_ERROR),
            ['common', 'da-nang'],
        );
        $config = (new BuildCityConfig())(...$files);
        $store = new PostgresCityConfigs($this->em->getConnection());
        self::assertSame(1, $store->save('da-nang', $config));
        self::assertSame(1, $store->save('da-nang', $config), 'The same content keeps the version.');
        self::assertSame(2, $store->save('da-nang', ['scene' => null] + $config));
        self::assertSame(3, $store->save('da-nang', $config));
        self::assertNull($store->save('atlantis', $config));

        $data = $this->show();
        self::assertSame(['version', 'scene', 'templates', 'order', 'places', 'areas', 'limits', 'bounds'], array_keys($data));
        self::assertSame([3, 'da-nang'], [$data['version'], $data['scene']]);
        self::assertSame(['code', 'icon', 'time', 'light', 'label', 'title', 'phrases'], array_keys($data['templates'][0]));
        self::assertSame('Го посидеть вечером', $data['templates'][0]['title']);
        self::assertSame('У моря', $data['areas'][2]['name']);
        self::assertSame([120, 14], [$data['limits']['leadMinutes'], $data['limits']['days']]);
        self::assertSame('Cầu Rồng', $this->show('vi')['places'][0]['name']);
    }

    public function testAnEmptyConfigAndAClosedCityDiffer(): void
    {
        $data = $this->show();
        self::assertSame([0, null, []], [$data['version'], $data['scene'], $data['templates']]);
        $this->forget();
        $db = $this->em->getConnection();
        $db->executeStatement("SET LOCAL vaxe.reason='test'");
        $db->executeStatement("UPDATE localities SET is_listed=false WHERE slug='da-nang'");
        self::assertSame(['code' => 'city_not_found'], $this->show(status: 404));
    }
}
