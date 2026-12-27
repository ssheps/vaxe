<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\DataFixtures\AppFixtures;
use App\Repository\PostgresPlaces;
use App\Service\Places\PlaceStore;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\HttpKernelInterface;

/** @phpstan-import-type Packed from PlaceStore */
final class PlacesApiTest extends KernelTestCase
{
    private HttpKernelInterface $app;
    private Connection $db;

    protected function setUp(): void
    {
        $this->app = self::bootKernel();
        $manager = self::getContainer()->get(EntityManagerInterface::class);
        self::assertInstanceOf(EntityManagerInterface::class, $manager);
        $this->db = $manager->getConnection();
        $this->db->beginTransaction();
        (new AppFixtures())->load($manager);
        $kept = (new PostgresPlaces($this->db))->replace('da-nang', [
            $this->place('street', 'Trần Phú', null, [[108.224, 16.06], [108.224, 16.07]]),
            $this->place('street', 'Đường 2 Tháng 9', null, [[108.22, 16.05], [108.22, 16.055]]),
            $this->place('house', '12', 'Trần Phú', [[108.2241, 16.062]]),
            $this->place('house', '120', 'Trần Phú', [[108.2241, 16.068]]),
            $this->place('place', 'Chợ Hàn', null, [[108.2242, 16.065]], 'Рынок Хан'),
            // Another city: the server would refuse an event there.
            $this->place('place', 'Hội An', null, [[108.33, 15.88]]),
        ]);
        self::assertSame(5, $kept);
    }

    /**
     * @param non-empty-list<array{float, float}> $line
     *
     * @return Packed
     */
    private function place(string $kind, string $name, ?string $address, array $line, ?string $ru = null): array
    {
        return ['kind' => $kind, 'name' => $name, 'nameRu' => $ru, 'nameEn' => null, 'address' => $address, 'lines' => [$line]];
    }

    protected function tearDown(): void
    {
        $this->db->rollBack();
        parent::tearDown();
    }

    /**
     * @param array<string, mixed> $body
     *
     * @return array<string, mixed>
     */
    private function call(string $path, array $body, int $status = 200, string $city = 'da-nang', string $locale = 'ru'): array
    {
        $response = $this->app->handle(Request::create(
            '/api/v2/'.$locale.'/cities/'.$city.'/places/'.$path,
            'POST',
            server: ['CONTENT_TYPE' => 'application/json'],
            content: json_encode($body, JSON_THROW_ON_ERROR),
        ));
        self::assertSame($status, $response->getStatusCode(), (string) $response->getContent());

        return json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    /** @return list<array{string, bool}> */
    private function names(string $text, string $locale = 'ru'): array
    {
        $names = [];
        foreach ($this->call('search', ['text' => $text], locale: $locale)['items'] as $item) {
            $names[] = [$item['name'], $item['exact']];
        }

        return $names;
    }

    public function testAnAddressIsFoundWithoutVietnameseMarks(): void
    {
        self::assertSame([['12 Trần Phú', true]], array_slice($this->names('12 tran phu, Da Nang'), 0, 1));
        self::assertSame([['Trần Phú', true]], array_slice($this->names('đường trần p'), 0, 1));
        self::assertSame([['Đường 2 Tháng 9', true]], $this->names('2 thang 9'));
        self::assertSame([], $this->names('hoi an'));
        self::assertSame([], $this->names('%'));
    }

    public function testAnUnknownHouseIsPutNextToItsNeighbour(): void
    {
        $found = $this->call('search', ['text' => '16 Tran Phu'])['items'];
        self::assertSame(['16 Trần Phú', false, 16.062], [$found[0]['name'], $found[0]['exact'], $found[0]['lat']]);
        // No neighbour within reach: the middle of the street.
        $found = $this->call('search', ['text' => '900 Tran Phu'])['items'];
        self::assertSame(['900 Trần Phú', false, 16.065], [$found[0]['name'], $found[0]['exact'], $found[0]['lat']]);
        self::assertSame([], $this->names('900 Nowhere'));
    }

    public function testAPlaceHasANameInTheLanguageOfTheVisitorAndItsStreet(): void
    {
        self::assertSame([['Рынок Хан', true]], $this->names('cho han'));
        self::assertSame([['Chợ Hàn', true]], $this->names('рынок', 'vi'));
        self::assertSame('Trần Phú', $this->call('search', ['text' => 'рынок'])['items'][0]['detail']);
    }

    public function testAPinGetsTheNameOfWhatIsUnderIt(): void
    {
        self::assertSame(['name' => 'Рынок Хан', 'exact' => true], $this->call('name', ['lat' => 16.06501, 'lng' => 108.2242]));
        self::assertSame(['name' => '12 Trần Phú', 'exact' => true], $this->call('name', ['lat' => 16.0621, 'lng' => 108.2241]));
        self::assertSame(['name' => 'Trần Phú', 'exact' => false], $this->call('name', ['lat' => 16.0635, 'lng' => 108.2247]));
        self::assertSame(['name' => null, 'exact' => false], $this->call('name', ['lat' => 16.08, 'lng' => 108.24]));
    }

    public function testWrongRequestsAreRefused(): void
    {
        self::assertSame('http_422', $this->call('search', ['text' => ''], 422)['code']);
        self::assertSame('http_422', $this->call('search', ['text' => str_repeat('a', 81)], 422)['code']);
        self::assertSame('http_422', $this->call('name', ['lat' => 91, 'lng' => 0], 422)['code']);
        self::assertSame('city_not_found', $this->call('search', ['text' => 'cho'], 404, 'nowhere')['code']);
    }
}
