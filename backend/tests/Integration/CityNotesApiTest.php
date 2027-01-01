<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\DataFixtures\AppFixtures;
use App\Entity\Country;
use App\Entity\Locality;
use App\Entity\Note;
use App\Entity\Tag;
use App\Http\ApiResponseListener;
use App\Tests\Fixtures\DemoNotes;
use Doctrine\DBAL\Exception\DriverException;
use Doctrine\DBAL\Exception\ForeignKeyConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\HttpKernelInterface;

final class CityNotesApiTest extends KernelTestCase
{
    private const string PATH = '/api/v1/cities/nha-trang/notes';
    private EntityManagerInterface $em;
    private HttpKernelInterface $app;

    protected function setUp(): void
    {
        $this->app = self::bootKernel();
        $manager = self::getContainer()->get(EntityManagerInterface::class);
        self::assertInstanceOf(EntityManagerInterface::class, $manager);
        $this->em = $manager;
        $connection = $this->em->getConnection();
        self::assertMatchesRegularExpression('/_test\d*$/', (string) $connection->fetchOne('SELECT current_database()'));
        $connection->beginTransaction();
        (new AppFixtures())->load($this->em);
        (new DemoNotes())->load($this->em);
        $this->em->clear();
    }

    protected function tearDown(): void
    {
        if (isset($this->em) && $this->em->getConnection()->isTransactionActive()) {
            $this->em->getConnection()->rollBack();
        }
        parent::tearDown();
    }

    private function request(string $path, int $status = 200, string $method = 'GET'): Response
    {
        $response = $this->app->handle(Request::create($path, $method));
        self::assertSame($status, $response->getStatusCode(), (string) $response->getContent());
        self::assertSame('application/json', $response->headers->get('Content-Type'));

        return $response;
    }

    public function testRepeatedFixturesPreserveContentAndThePublicContract(): void
    {
        $this->em->getConnection()->executeStatement("UPDATE notes SET title = 'Edited' WHERE id = 'coffee'");
        (new AppFixtures())->load($this->em);
        (new DemoNotes())->load($this->em);
        $this->em->clear();

        $response = $this->request(self::PATH);
        $data = json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR);
        self::assertSame(['items'], array_keys($data));
        self::assertSame(['coffee', 'ping', 'scooter'], array_column($data['items'], 'id'));
        self::assertSame(['Кофе', 'Еда'], $data['items'][0]['tags']);
        self::assertSame(['Прогулки', 'Пляж'], $data['items'][2]['tags']);
        self::assertSame('Edited', $data['items'][0]['title']);
        foreach ($data['items'] as $item) {
            self::assertEqualsCanonicalizing(['id', 'title', 'tags', 'paragraphs', 'idea', 'illustration'], array_keys($item));
            self::assertNotEmpty($item['paragraphs']);
            self::assertContainsOnlyString($item['paragraphs']);
        }
    }

    public function testEmptyCityIsolationLimitAndTieBreak(): void
    {
        $country = $this->em->find(Country::class, 'VN');
        self::assertNotNull($country);
        $city = new Locality($country, 'hue', 'Хюэ', 'Hue', true, isListed: true, timeZone: 'Asia/Ho_Chi_Minh');
        $this->em->persist($city);
        $this->em->flush();
        $path = '/api/v1/cities/hue/notes';
        self::assertJsonStringEqualsJsonString('{"items":[]}', (string) $this->request($path)->getContent());

        $tags = [];
        foreach (['sport', 'beach'] as $code) {
            $tag = $this->em->find(Tag::class, $code);
            self::assertNotNull($tag);
            $tags[] = $tag;
        }
        foreach (['d', 'c', 'b', 'a'] as $id) {
            $this->em->persist(new Note($id, $city, 1, 'ping', 'Title', 'Invite', ['Body'], $tags, $this->em->getReference(\App\Entity\Locale::class, 'ru') ?? throw new \LogicException('Missing locale')));
        }
        $this->em->flush();
        $this->em->clear();
        $data = json_decode((string) $this->request($path)->getContent(), true, flags: JSON_THROW_ON_ERROR);
        self::assertSame(['a', 'b', 'c'], array_column($data['items'], 'id'));
        foreach ($data['items'] as $item) {
            self::assertSame(['Спорт', 'Пляж'], $item['tags']);
        }
    }

    public function testUnknownCityIsNotAnEmptyFeed(): void
    {
        $response = $this->request('/api/v1/cities/unknown/notes', 404);
        self::assertJsonStringEqualsJsonString('{"code":"city_not_found"}', (string) $response->getContent());
    }

    public function testMethodAndHealthContract(): void
    {
        $response = $this->request(self::PATH, 405, 'POST');
        self::assertStringContainsString('GET', (string) $response->headers->get('Allow'));
        self::assertJsonStringEqualsJsonString('{"status":"ok"}', (string) $this->request('/api/health')->getContent());
    }

    public function testDatabaseRejectsNonStringParagraphs(): void
    {
        try {
            $this->em->getConnection()->executeStatement("UPDATE notes SET paragraphs = '[42]' WHERE id = 'coffee'");
            self::fail('Expected a PostgreSQL check violation.');
        } catch (DriverException $error) {
            self::assertSame('23514', $error->getSQLState());
        }
    }

    public function testInternalFailureDoesNotExposeExceptionDetails(): void
    {
        $event = new ExceptionEvent(
            $this->app,
            Request::create(self::PATH),
            HttpKernelInterface::MAIN_REQUEST,
            new \RuntimeException('Private database details'),
        );
        $listener = self::getContainer()->get(ApiResponseListener::class);
        self::assertInstanceOf(ApiResponseListener::class, $listener);
        $listener->onException($event);
        $response = $event->getResponse();
        self::assertNotNull($response);
        self::assertSame(500, $response->getStatusCode());
        self::assertJsonStringEqualsJsonString('{"code":"internal_error"}', (string) $response->getContent());
    }

    public function testCannotRemoveReferencedCountry(): void
    {
        $this->expectException(ForeignKeyConstraintViolationException::class);
        $this->em->getConnection()->executeStatement("DELETE FROM countries WHERE code = 'VN'");
    }

    public function testLocalizedNotesHaveStableIdentityAcrossLanguages(): void
    {
        foreach (['ru', 'en', 'vi'] as $locale) {
            $response = $this->request("/api/v2/$locale/cities/nha-trang/notes");
            $items = json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR)['items'];
            self::assertSame(['coffee', 'ping', 'scooter'], array_column($items, 'id'));
            self::assertSame([$locale, $locale, $locale], array_column($items, 'locale'));
            self::assertSame(['coffee', 'food'], $items[0]['tags']);
            $titles[$locale] = $items[0]['title'];
        }
        self::assertCount(3, array_unique($titles));
        $this->request('/api/v2/fr/cities/nha-trang/notes', 404);
        $this->request('/api/v2/en/cities/unknown/notes', 404);
    }

    public function testMissingTranslationDoesNotRemoveTheNote(): void
    {
        $this->em->getConnection()->executeStatement(
            "DELETE FROM note_translations WHERE note_id = 'coffee' AND locale = 'vi'",
        );
        $response = $this->request('/api/v2/vi/cities/nha-trang/notes');
        $items = json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR)['items'];
        self::assertSame(['ru', 'vi', 'vi'], array_column($items, 'locale'));
        self::assertSame('Кофе, лёд и много сгущёнки', $items[0]['title']);
    }

    public function testEnglishOriginalWithAndWithoutRussianTranslation(): void
    {
        $db = $this->em->getConnection();
        $db->executeStatement(<<<'SQL'
            INSERT INTO notes(id, locality_id, position, illustration, title, idea, paragraphs, original_locale)
            SELECT 'english', id, 0, 'neutral', 'Walk', 'Join us', '["Park"]', 'en'
            FROM localities WHERE slug='nha-trang'
            SQL);
        $db->executeStatement("INSERT INTO note_tags(note_id, tag_code, position) VALUES('english','walks',0)");
        $read = fn (string $path): array => json_decode((string) $this->request($path)->getContent(), true, flags: JSON_THROW_ON_ERROR)['items'];
        $ru = '/api/v2/ru/cities/nha-trang/notes';
        self::assertSame(['coffee', 'ping', 'scooter'], array_column($read(self::PATH), 'id'));
        self::assertSame('en', $read($ru)[0]['locale']);
        $db->executeStatement(<<<'SQL'
            INSERT INTO note_translations(note_id,locale,title,idea,paragraphs)
            VALUES ('english','ru','Прогулка','Пойдём','["Парк"]')
            SQL);
        self::assertSame('Прогулка', $read(self::PATH)[0]['title']);
        self::assertSame('ru', $read($ru)[0]['locale']);
        self::assertSame('Walk', $read('/api/v2/vi/cities/nha-trang/notes')[0]['title']);
        $this->expectException(DriverException::class);
        $db->executeStatement("UPDATE note_translations SET locale='en' WHERE note_id='english'");
    }

    /** @return array<string,mixed> */
    private function resolve(string $payload, int $status = 200): array
    {
        $request = Request::create('/api/v2/vi/locations/resolve', 'POST', server: ['CONTENT_TYPE' => 'application/json'], content: $payload);
        $response = $this->app->handle($request);
        self::assertSame($status, $response->getStatusCode(), (string) $response->getContent());
        self::assertTrue($response->headers->hasCacheControlDirective('no-store'));

        return json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    public function testDirectoryAndCoordinates(): void
    {
        $catalog = json_decode((string) $this->request('/api/v2/ru/locations/supported')->getContent(), true, flags: JSON_THROW_ON_ERROR);
        self::assertSame(['Дананг','Нячанг'], array_column($catalog['countries'][0]['cities'], 'name'));
        $id = $catalog['countries'][0]['cities'][1]['id'];
        $manual = json_encode(['source' => 'manual', 'cityId' => $id], JSON_THROW_ON_ERROR);
        $city = $this->resolve($manual)['city'];
        self::assertSame('Nha Trang', $city['name']);
        self::assertSame(['date', 'status', 'sunrise', 'sunset', 'dawn', 'dusk'], array_keys($city['sun']));
        self::assertMatchesRegularExpression('/^\d{4}-\d\d-\d\dT05:|^\d{4}-\d\d-\d\dT06:/', $city['sun']['sunrise']);
        self::assertArrayNotHasKey('latitude', $city);
        self::assertStringNotContainsString('sun', json_encode($catalog, JSON_THROW_ON_ERROR));
        $geo = static fn (float $lng): string => json_encode([
            'source' => 'browser', 'latitude' => 12.245, 'longitude' => $lng, 'accuracyMeters' => 105,
            'capturedAt' => gmdate('Y-m-d\TH:i:s.000\Z'),
        ], JSON_THROW_ON_ERROR);
        self::assertSame('approve', $this->resolve($geo(109.194))['decision']);
        self::assertSame('ambiguous_location', $this->resolve($geo(109.17))['reason']);
        self::assertSame('outside_coverage', $this->resolve($geo(110))['reason']);
        $db = $this->em->getConnection();
        $db->executeStatement("SET LOCAL vaxe.reason = 'integration'");
        $db->executeStatement('UPDATE locality_areas SET active=false WHERE locality_id=?', [$id]);
        self::assertNull($this->resolve($manual)['city']['sun']);
        $db->executeStatement('UPDATE locality_areas SET active=true WHERE locality_id=?', [$id]);
        $db->executeStatement("UPDATE countries SET is_supported=false WHERE code='VN'");
        self::assertSame('city_unavailable', $this->resolve($manual)['reason']);
        self::assertSame('outside_coverage', $this->resolve($geo(109.194))['reason']);
        self::assertSame('{"countries":[]}', $this->request('/api/v2/en/locations/supported')->getContent());
        $this->request(self::PATH, 404);
        $this->request('/api/v2/en/cities/nha-trang/notes', 404);
    }

    public function testAFarGuestIsOfferedTheClosestCitiesOfALongList(): void
    {
        $db = $this->em->getConnection();
        $count = static fn (int $from, int $to): int => (int) $db->executeStatement(<<<'SQL'
            INSERT INTO localities (country_code, slug, name_ru, name_en, time_zone, is_supported, is_listed)
            SELECT 'VN', 'city-' || n, 'Город ' || n, 'City ' || n, 'Asia/Ho_Chi_Minh', true, true
            FROM generate_series(CAST(? AS int), CAST(? AS int)) n
            SQL, [$from, $to]);
        $count(1, 98);
        // Two cities per degree to the north of Da Nang, the last ten without an area.
        $db->executeStatement(<<<'SQL'
            INSERT INTO locality_areas (locality_id, revision, source, license, reviewer, approved_at, active, shape)
            SELECT id, 1, 'test', 'test', 'test', now(), true,
                ST_Multi(ST_MakeEnvelope(108, 20 + n * 0.5, 108.1, 20.1 + n * 0.5, 4326))
            FROM (SELECT id, CAST(substr(slug, 6) AS int) AS n FROM localities WHERE slug LIKE 'city-%') made
            WHERE n <= 88
            SQL);
        $listed = function (): array {
            $body = (string) $this->request('/api/v2/ru/locations/supported')->getContent();

            return array_column(json_decode($body, true, flags: JSON_THROW_ON_ERROR)['countries'][0]['cities'], 'slug', 'id');
        };
        $slugs = $listed();
        self::assertCount(100, $slugs);
        $from = fn (float $lat, float $lng): array => $this->resolve(json_encode([
            'source' => 'browser', 'latitude' => $lat, 'longitude' => $lng, 'accuracyMeters' => 105,
            'capturedAt' => gmdate('Y-m-d\TH:i:s.000\Z'),
        ], JSON_THROW_ON_ERROR));
        $offered = static fn (array $decision): array => array_map(static fn (int $id): string => $slugs[$id], $decision['nearest']);
        self::assertSame(['city-40', 'city-41', 'city-39'], $offered($from(40.2, 108.05)));
        self::assertSame(['nha-trang', 'da-nang', 'city-1'], $offered($from(1.35, 103.82)));
        self::assertSame([], $from(12.245, 109.194)['nearest']);
        $db->executeStatement("SET LOCAL vaxe.reason = 'integration'");
        $db->executeStatement("UPDATE localities SET is_listed=false WHERE slug='city-40'");
        self::assertSame(['city-41', 'city-39', 'city-42'], $offered($from(40.2, 108.05)));
        $count(99, 499);
        self::assertCount(500, $listed());
        $count(500, 500);
        $this->request('/api/v2/ru/locations/supported', 503);
    }

    public function testMalformedLocations(): void
    {
        foreach (['{"cityId":"1","source":"manual"}','{"source":"manual","cityId":1,"cityId":2}',
            '{"source":"manual","cityId":-1}', '{"source":"manual","cityId":1,"other":0}'] as $body) {
            self::assertSame('invalid_location', $this->resolve($body, 422)['code']);
        }
        self::assertSame('malformed_json', $this->resolve('{', 400)['code']);
    }

    public function testCliAndKafkaShareSingleWorkAndNeverPublish(): void
    {
        $db = $this->em->getConnection();
        $id = (int) $db->fetchOne("SELECT id FROM localities WHERE slug='nha-trang'");
        $db->executeStatement("UPDATE locales SET generation_enabled=true WHERE code='en'");
        $db->executeStatement(<<<'SQL'
            INSERT INTO generation_briefs(locality_id,revision,slot,locale,payload,reviewer,expires_at)
            VALUES (?,1,'solo','en','{"facts":{"F1":"An editorial test"}}','test',now()+interval '1 hour')
            SQL, [$id]);
        $service = self::getContainer()->get(\App\Service\RequestCityGeneration::class);
        self::assertInstanceOf(\App\Service\RequestCityGeneration::class, $service);
        $command = new \Symfony\Component\Console\Tester\CommandTester(new \App\Command\GenerateArticlesCommand($service));
        $arguments = ['--city' => ['Нячанг','nha-trang'], '--country' => 'vn','--locale' => ['en'],'--count' => '1','--json' => true];
        self::assertSame(0, $command->execute($arguments + ['--dry-run' => true]), $command->getDisplay());
        self::assertSame(0, (int) $db->fetchOne('SELECT COUNT(*) FROM generation_jobs'));
        self::assertSame(0, $command->execute($arguments), $command->getDisplay());
        $job = json_decode($command->getDisplay(), true, flags: JSON_THROW_ON_ERROR)['cities'][0]['slots'][0]['jobId'];
        $handle = self::getContainer()->get(\App\Service\EditorialEvent::class);
        self::assertInstanceOf(\App\Service\EditorialEvent::class, $handle);
        $payload = json_encode([
            'schemaVersion' => 1, 'eventId' => '5c35777b-9893-4efe-bced-b10bb0dbc338',
            'occurredAt' => gmdate('Y-m-d\TH:i:s\Z'), 'cityId' => $id, 'kind' => 'articles', 'count' => 1,
            'locale' => 'en', 'briefVersion' => 1, 'countrySupportVersion' => 0,'citySupportVersion' => 0,
        ], JSON_THROW_ON_ERROR);
        $first = $handle((string) $id, $payload);
        self::assertSame($job, $first['cities'][0]['slots'][0]['jobId']);
        self::assertEquals($first, $handle((string) $id, $payload));
        self::assertSame(1, (int) $db->fetchOne('SELECT COUNT(*) FROM generation_jobs'));
        self::assertSame(1, (int) $db->fetchOne("SELECT COUNT(*) FROM messenger_messages WHERE queue_name='default'"));
        $generator = $this->createMock(\App\Service\DraftGenerator::class);
        $generator->expects(self::once())->method('generate')->willReturn([
            'status' => 'draft', 'cityId' => $id, 'slot' => 'solo', 'locale' => 'en',
            'title' => 'A walk', 'idea' => 'Join me?', 'tags' => ['walks'], 'illustration' => 'neutral',
            'paragraphs' => [
                ['kind' => 'fact', 'text' => 'An editorial test.', 'factIds' => ['F1']],
                ['kind' => 'suggestion', 'text' => str_repeat('Look for a new detail. ', 11), 'factIds' => []],
            ],
        ]);
        $store = self::getContainer()->get(\App\Repository\PostgresGenerationStore::class);
        self::assertInstanceOf(\App\Repository\PostgresGenerationStore::class, $store);
        $handler = new \App\Service\RunGenerationJob($store, $generator);
        $handler(new \App\Dto\GenerationJob($job));
        $handler(new \App\Dto\GenerationJob($job));
        self::assertSame('draft_ready', $db->fetchOne('SELECT status FROM generation_jobs'));
        self::assertSame(1, (int) $db->fetchOne('SELECT COUNT(*) FROM generation_artifacts'));
        self::assertSame(3, (int) $db->fetchOne('SELECT COUNT(*) FROM notes'));
        self::assertSame(3, $command->execute(array_replace($arguments, ['--count' => '3'])));
        self::assertSame(2, $command->execute(array_replace($arguments, ['--locale' => ['vi']])));
        self::assertSame(2, $command->execute(array_replace($arguments, ['--count' => '4'])));
    }

    public function testSupportRevocationStopsQueuedCover(): void
    {
        $db = $this->em->getConnection();
        $db->executeStatement(<<<'SQL'
            INSERT INTO generation_briefs(locality_id,revision,slot,payload,reviewer,expires_at)
            SELECT id,1,'cover','{"scene":"seaside"}','test',now()+interval '1 hour'
            FROM localities WHERE slug='nha-trang'
            SQL);
        $service = self::getContainer()->get(\App\Service\RequestCityGeneration::class);
        self::assertInstanceOf(\App\Service\RequestCityGeneration::class, $service);
        $cmd = new \Symfony\Component\Console\Tester\CommandTester(new \App\Command\GenerateCityViewCommand($service));
        self::assertSame(0, $cmd->execute(['--city'=>['Nha Trang']]), $cmd->getDisplay());
        $job = $db->fetchOne('SELECT id FROM generation_jobs');
        $db->executeStatement("SET LOCAL vaxe.reason='test revocation'");
        $db->executeStatement("UPDATE localities SET is_supported=false WHERE slug='nha-trang'");
        $handler = self::getContainer()->get(\App\Service\RunGenerationJob::class);
        self::assertInstanceOf(\App\Service\RunGenerationJob::class, $handler);
        $handler(new \App\Dto\GenerationJob($job));
        self::assertSame('cancelled', $db->fetchOne('SELECT status FROM generation_jobs'));
        self::assertSame(2, $cmd->execute(['--city'=>['Nha Trang']]));
    }

    private function ask(string $city, string $body, int $status = 200): string
    {
        $request = Request::create("/api/v2/ru/cities/$city/requests", 'POST', server: ['CONTENT_TYPE' => 'application/json'], content: $body);
        $response = $this->app->handle($request);
        self::assertSame($status, $response->getStatusCode(), (string) $response->getContent());

        return (string) $response->getContent();
    }

    public function testCityRequestsKeepAddressesAndPrepareTheCityOnce(): void
    {
        $db = $this->em->getConnection();
        $count = static fn (string $table): int => (int) $db->fetchOne("SELECT COUNT(*) FROM $table");

        // Generation is off by default: the address is kept and nothing is scheduled.
        $first = $this->ask('da-nang', '{"email":" Guest@Example.com "}');
        self::assertSame('{"status":"accepted"}', $first);
        self::assertSame($first, $this->ask('da-nang', '{"email":"guest@example.com"}'));
        self::assertSame(['guest@example.com'], $db->fetchFirstColumn('SELECT email FROM city_requests'));
        self::assertSame(0, $count('generation_batches') + $count('city_preparations'));

        // Approved facts appear later: the next address starts the work, the following one does not.
        $db->executeStatement("UPDATE locales SET generation_enabled=true WHERE code='ru'");
        $db->executeStatement(<<<'SQL'
            INSERT INTO generation_briefs(locality_id,revision,slot,locale,payload,reviewer,expires_at)
            SELECT id,1,'solo','ru','{"facts":{"F1":"An editorial test"}}','test',now()+interval '1 hour'
            FROM localities WHERE slug='da-nang'
            SQL);
        $this->ask('da-nang', '{"email":"second@example.com"}');
        $this->ask('da-nang', '{"email":"third@example.com"}');
        self::assertSame(3, $count('city_requests'));
        self::assertSame([1, 1, 1], [$count('city_preparations'), $count('generation_batches'), $count('generation_jobs')]);
    }

    public function testCityRequestsRejectBadInputAndHiddenCities(): void
    {
        foreach (['{"email":"nope"}', '{"email":""}', '{}', '{"email":7}', '{"email":"'.str_repeat('a', 250).'@example.com"}'] as $body) {
            self::assertSame('{"code":"http_422"}', $this->ask('da-nang', $body, 422));
        }
        self::assertSame('{"code":"http_400"}', $this->ask('da-nang', '{', 400));
        self::assertSame('{"code":"city_not_found"}', $this->ask('unknown', '{"email":"a@example.com"}', 404));
        $db = $this->em->getConnection();
        $db->executeStatement("SET LOCAL vaxe.reason='integration'");
        $db->executeStatement("UPDATE localities SET is_supported=false WHERE slug='da-nang'");
        $this->ask('da-nang', '{"email":"a@example.com"}', 404);
        self::assertSame(0, (int) $db->fetchOne('SELECT COUNT(*) FROM city_requests'));
    }
}
