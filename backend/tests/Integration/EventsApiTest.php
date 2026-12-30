<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\DataFixtures\AppFixtures;
use App\Dto\Browser;
use App\Repository\PostgresCityConfigs;
use App\Service\BuildCityConfig;
use App\Service\CityConfigCache;
use App\Service\Events\AfterMeetings;
use App\Tests\Fixtures\LegalStubs;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\HttpKernelInterface;

/** Every person here is a separate browser with its own cookies, as on the real site. */
final class EventsApiTest extends KernelTestCase
{
    private const string CITY = '/api/v2/ru/cities/da-nang/events';
    private const string EVENT = '/api/v2/ru/events/';

    private HttpKernelInterface $app;
    private Connection $db;
    private Response $last;
    /** @var array<string, array<string, string>> */
    private array $cookies = [];

    protected function setUp(): void
    {
        $this->app = self::bootKernel();
        $manager = self::getContainer()->get(EntityManagerInterface::class);
        self::assertInstanceOf(EntityManagerInterface::class, $manager);
        $this->db = $manager->getConnection();
        $this->db->beginTransaction();
        (new AppFixtures())->load($manager);
        $files = array_map(
            static fn (string $name): array => json_decode((string) file_get_contents(dirname(__DIR__, 2).'/resources/city-configs/'.$name.'.json'), true, flags: JSON_THROW_ON_ERROR),
            ['common', 'da-nang'],
        );
        (new PostgresCityConfigs($this->db))->save('da-nang', (new BuildCityConfig())(...$files));
        LegalStubs::publish($this->db);
        $this->forget();
    }

    protected function tearDown(): void
    {
        $this->db->rollBack();
        $this->forget();
        parent::tearDown();
    }

    private function forget(): void
    {
        $cache = self::getContainer()->get(CityConfigCache::class);
        self::assertInstanceOf(CityConfigCache::class, $cache);
        $cache->forget('da-nang');
    }

    /**
     * @param array<string, mixed>|null $body
     *
     * @return array<string, mixed>
     */
    private function call(string $who, string $method, string $path, ?array $body = null, int $status = 200): array
    {
        $server = $body === null ? [] : ['CONTENT_TYPE' => 'application/json'];
        $request = Request::create($path, $method, cookies: $this->cookies[$who] ?? [], server: $server, content: $body === null ? null : json_encode($body, JSON_THROW_ON_ERROR));
        $this->last = $this->app->handle($request);
        self::assertSame($status, $this->last->getStatusCode(), $method.' '.$path.': '.$this->last->getContent());
        foreach ($this->last->headers->getCookies() as $cookie) {
            self::assertTrue($cookie->isHttpOnly());
            self::assertStringNotContainsString($cookie->getValue() ?? $cookie->getName(), (string) $this->last->getContent(), 'A key must not get into the body.');
            $this->cookies[$who][$cookie->getName()] = (string) $cookie->getValue();
        }

        return str_starts_with((string) $this->last->headers->get('Content-Type'), 'application/json')
            ? json_decode((string) $this->last->getContent(), true, flags: JSON_THROW_ON_ERROR) : [];
    }

    /** @param array<string, mixed>|null $body */
    private function refuse(string $who, string $method, string $path, int $status, string $code, ?array $body = null): void
    {
        self::assertSame($code, $this->call($who, $method, $path, $body, $status)['code']);
    }

    /** @return array<string, string> */
    private function query(string $url): array
    {
        preg_match_all('/([a-z]+)=([^&]+)/', (string) parse_url($url, PHP_URL_QUERY), $found);

        return array_combine($found[1], array_map(urldecode(...), $found[2]));
    }

    private function code(string $subject): string
    {
        self::assertMatchesRegularExpression('/^\d{6}/', $subject);

        return substr($subject, 0, 6);
    }

    /** @return array{name: string, email: string} */
    private function signIn(string $who, string $provider = 'google', bool $hideEmail = false): array
    {
        $url = $this->call($who, 'POST', '/api/v2/auth/'.$provider.'/start', ['returnTo' => '/?event=1'])['url'];
        $query = $this->query($url);
        $person = $this->call($who, 'GET', '/api/demo/'.$provider.'/accounts')['accounts'][0];
        $back = $this->call($who, 'POST', '/api/demo/'.$provider.'/consent', ['state' => $query['state'], 'account' => $person['id'], 'hideEmail' => $hideEmail])['url'];
        $query = $this->query($back);
        $done = $this->call($who, 'POST', '/api/v2/ru/auth/callback', $query);
        self::assertSame(['/?event=1', true], [$done['returnTo'], $done['named']]);
        $this->accept($who);

        return $this->call($who, 'GET', '/api/v2/me')['account'];
    }

    private function accept(string $who): void
    {
        $documents = $this->call($who, 'GET', '/api/v2/me')['mustAccept'];
        if ($documents !== []) {
            self::assertSame([], $this->call($who, 'PUT', '/api/v2/me/consents', ['locale' => 'ru', 'consents' => $documents])['mustAccept']);
        }
    }

    /**
     * @param array<string, mixed> $changes
     *
     * @return array<string, mixed>
     */
    private function input(array $changes = [], string $start = '+1 day'): array
    {
        $at = new \DateTimeImmutable($start, new \DateTimeZone('Asia/Ho_Chi_Minh'));

        return $changes + [
            'requestId' => sprintf('%08x-0000-4000-8000-000000000000', random_int(0, 0xFFFFFFFF)),
            'kind' => 'games', 'title' => 'Го на настолки', 'about' => 'Игры с меня, правила объясню.',
            'date' => $at->format('Y-m-d'), 'time' => $at->format('H:i'),
            'place' => 'Парк APEC', 'lat' => 16.0586, 'lng' => 108.2233, 'picture' => 'dice',
        ];
    }

    /** @param array<string, mixed> $changes */
    private function create(string $who, array $changes = []): string
    {
        return $this->call($who, 'POST', self::CITY, $this->input($changes))['card']['id'];
    }

    /** @return list<string> */
    private function letters(string $who): array
    {
        return array_column($this->call($who, 'GET', '/api/demo/letters')['letters'], 'kind');
    }

    private function meet(string $id, string $author, string $guest): void
    {
        $this->call($guest, 'PUT', self::EVENT.$id.'/participation');
        $this->call($author, 'POST', '/api/demo/events/'.$id.'/rewind');
        $this->call($guest, 'PUT', self::EVENT.$id.'/meeting', ['yes' => true]);
    }

    public function testEveryBrowserSignsInAsSomebodyElseAndComesBackAsTheSamePerson(): void
    {
        $laptop = $this->signIn('laptop');
        $phone = $this->signIn('phone');
        $apple = $this->signIn('private', 'apple', true);
        self::assertCount(3, array_unique([$laptop['email'], $phone['email'], $apple['email']]));
        self::assertStringEndsWith('@privaterelay.vaxe.test', $apple['email']);

        $this->call('laptop', 'DELETE', '/api/v2/session');
        self::assertNull($this->call('laptop', 'GET', '/api/v2/me')['account']);
        self::assertSame($laptop['email'], $this->signIn('laptop')['email']);
    }

    public function testAForeignOrRepeatedReturnFromAProviderIsRefused(): void
    {
        $this->refuse('guest', 'POST', '/api/v2/ru/auth/callback', 409, 'sign_in_expired', ['code' => 'x', 'state' => str_repeat('a', 64)]);
        $url = $this->call('guest', 'POST', '/api/v2/auth/google/start', ['returnTo' => '/'])['url'];
        $query = $this->query($url);
        $this->call('guest', 'GET', '/api/demo/google/accounts');
        $back = $this->call('guest', 'POST', '/api/demo/google/consent', ['state' => $query['state']])['url'];
        $query = $this->query($back);
        $this->refuse('thief', 'POST', '/api/v2/ru/auth/callback', 409, 'sign_in_expired', ['code' => $query['code'], 'state' => $query['state']]);
        $cookies = $this->cookies['guest'];
        $this->call('guest', 'POST', '/api/v2/ru/auth/callback', $query);
        $this->cookies['guest'] = $cookies;
        $this->refuse('guest', 'POST', '/api/v2/ru/auth/callback', 409, 'sign_in_expired', ['code' => $query['code'], 'state' => $query['state']]);
        foreach (['https://evil.example', '//evil.example', '/\\evil.example'] as $page) {
            $this->refuse('guest', 'POST', '/api/v2/auth/google/start', 422, 'http_422', ['returnTo' => $page]);
        }
    }

    public function testAnEmailCodeWorksOnceAndOnlyFiveTimesWrong(): void
    {
        $email = ['email' => ' Anya@Example.com '];
        $this->call('anya', 'POST', '/api/v2/ru/auth/email', $email);
        $letter = $this->call('anya', 'GET', '/api/demo/letters')['letters'][0];
        self::assertSame('anya@example.com', $letter['email']);
        self::assertSame([], $this->letters('stranger'), 'A letter is visible only where the address was entered.');
        $code = $this->code($letter['subject']);
        $right = $email + ['code' => $code];
        $wrong = $email + ['code' => $code === '000000' ? '111111' : '000000'];
        $this->refuse('anya', 'POST', '/api/v2/ru/auth/email/confirm', 422, 'code_wrong', $wrong);
        self::assertFalse($this->call('anya', 'POST', '/api/v2/ru/auth/email/confirm', $right)['named']);
        $this->refuse('anya', 'POST', '/api/v2/ru/auth/email/confirm', 409, 'code_expired', $right);
        $this->accept('anya');
        $this->refuse('anya', 'POST', self::CITY, 409, 'name_required', $this->input());
        self::assertSame('Аня', $this->call('anya', 'PATCH', '/api/v2/me', ['name' => ' Аня '])['account']['name']);

        $this->call('anya', 'POST', '/api/v2/ru/auth/email', $email);
        $code = $this->code($this->call('anya', 'GET', '/api/demo/letters')['letters'][0]['subject']);
        $wrong['code'] = $code === '000000' ? '111111' : '000000';
        for ($i = 0; $i < 5; ++$i) {
            $this->refuse('anya', 'POST', '/api/v2/ru/auth/email/confirm', 422, 'code_wrong', $wrong);
        }
        $this->refuse('anya', 'POST', '/api/v2/ru/auth/email/confirm', 409, 'code_expired', $email + ['code' => $code]);
    }

    public function testThePlaceAndTheAuthorOpenStepByStep(): void
    {
        $author = $this->signIn('author');
        $id = $this->create('author');
        $guest = $this->call('guest', 'GET', self::EVENT.$id);
        self::assertSame(['Центр, у реки Хан', null, null, null, null], [$guest['card']['area'], $guest['place']['name'], $guest['place']['lat'], $guest['people'], $guest['talk']]);
        self::assertNotSame([16.0586, 108.2233], [$guest['place']['areaLat'], $guest['place']['areaLng']]);
        self::assertStringNotContainsString('APEC', (string) $this->last->getContent());
        self::assertStringNotContainsString($author['email'], (string) $this->last->getContent());

        $this->call('author', 'PUT', self::EVENT.$id.'/how', ['kind' => 'telegram', 'value' => 't.me/anya_games']);
        $this->signIn('tim');
        $reader = $this->call('tim', 'GET', self::EVENT.$id);
        self::assertSame([null, null, [], []], [$reader['place']['name'], $reader['how'], $reader['people'], $reader['talk']]);

        $joined = $this->call('tim', 'PUT', self::EVENT.$id.'/participation');
        self::assertSame(['Парк APEC', '@anya_games', 1], [$joined['place']['name'], $joined['how']['value'], $joined['card']['going']]);
        self::assertSame(1, $this->call('tim', 'PUT', self::EVENT.$id.'/participation')['card']['going']);
        $left = $this->call('tim', 'DELETE', self::EVENT.$id.'/participation');
        self::assertSame([null, null, 0, true], [$left['place']['name'], $left['how'], $left['card']['going'], $left['canJoin']]);
        $this->refuse('author', 'PUT', self::EVENT.$id.'/participation', 409, 'own_event');
        $this->refuse('guest', 'PUT', self::EVENT.$id.'/participation', 401, 'sign_in_required');
    }

    public function testTheFirstCompanyIsNewsAndANewcomerTradesNamesForSigns(): void
    {
        $this->signIn('author');
        $id = $this->create('author');
        foreach (['tim', 'lan'] as $who) {
            $this->signIn($who);
            $this->call($who, 'PUT', self::EVENT.$id.'/participation');
        }
        $this->call('tim', 'DELETE', self::EVENT.$id.'/participation');
        $this->call('tim', 'PUT', self::EVENT.$id.'/participation');
        self::assertSame(['first', 'welcome'], $this->letters('author'));
        $own = $this->call('author', 'GET', self::EVENT.$id);
        self::assertSame([true, null, 2], [$own['asksHow'], $own['people'], $own['card']['going']]);
        foreach ([['telegram', 'я'], ['whatsapp', '12'], ['link', 'javascript:alert(1)'], ['link', 'http://a.b'], ['look', ' ']] as [$kind, $value]) {
            $this->refuse('author', 'PUT', self::EVENT.$id.'/how', 422, 'how_invalid', ['kind' => $kind, 'value' => $value]);
        }
        $this->refuse('tim', 'PUT', self::EVENT.$id.'/how', 403, 'not_author', ['kind' => 'look', 'value' => 'В кепке']);
        $told = $this->call('author', 'PUT', self::EVENT.$id.'/how', ['kind' => 'look', 'value' => 'В жёлтой кепке']);
        self::assertCount(2, $told['people']);
        self::assertFalse($told['asksHow']);
    }

    public function testANewcomerLeadsOneEventUntilSomebodyConfirmsIt(): void
    {
        $this->signIn('author');
        $input = $this->input();
        $id = $this->call('author', 'POST', self::CITY, $input)['card']['id'];
        self::assertSame($id, $this->call('author', 'POST', self::CITY, $input)['card']['id'], 'A retry is the same event.');
        self::assertSame($id, $this->call('author', 'GET', '/api/v2/me')['account']['busyWith']);
        $this->refuse('author', 'POST', self::CITY, 409, 'first_event_unfinished', $this->input());
        $this->call('author', 'POST', self::EVENT.$id.'/cancel');
        $this->refuse('author', 'POST', self::CITY, 403, 'approve_needs_experience', $this->input(['approve' => true]));

        $id = $this->create('author');
        $this->signIn('tim');
        $this->refuse('tim', 'PUT', self::EVENT.$id.'/meeting', 403, 'not_participant', ['yes' => true]);
        $this->call('tim', 'PUT', self::EVENT.$id.'/participation');
        $this->refuse('tim', 'PUT', self::EVENT.$id.'/meeting', 409, 'meeting_ahead', ['yes' => true]);
        $this->refuse('tim', 'POST', '/api/demo/events/'.$id.'/rewind', 404, 'event_not_found');
        $this->call('author', 'POST', '/api/demo/events/'.$id.'/rewind');
        self::assertContains('met', $this->letters('tim'));
        self::assertSame($id, $this->call('tim', 'GET', self::CITY)['yours'][0]['id']);
        self::assertSame([], $this->call('tim', 'GET', self::CITY)['events']);
        $this->call('tim', 'PUT', self::EVENT.$id.'/meeting', ['yes' => false]);
        $this->refuse('author', 'POST', self::CITY, 409, 'first_event_unfinished', $this->input());
        $this->call('tim', 'PUT', self::EVENT.$id.'/meeting', ['yes' => true]);
        self::assertSame([true, null], array_slice(array_values($this->call('author', 'GET', '/api/v2/me')['account']), 2));
        $this->create('author');
        $this->create('author', ['approve' => true]);
    }

    public function testAnExperiencedAuthorConfirmsPeople(): void
    {
        $this->signIn('author');
        $this->signIn('tim');
        $this->meet($this->create('author'), 'author', 'tim');
        $id = $this->create('author', ['approve' => true]);
        $asked = $this->call('tim', 'PUT', self::EVENT.$id.'/participation');
        self::assertSame(['asked', null, 0], [$asked['card']['joined'], $asked['place']['name'], $asked['card']['going']]);
        self::assertNull($asked['requests']);
        $request = $this->call('author', 'GET', self::EVENT.$id)['requests'][0]['id'];
        $this->refuse('tim', 'PUT', self::EVENT.$id.'/requests/'.$request, 403, 'not_author', ['yes' => true]);
        $this->call('author', 'PUT', self::EVENT.$id.'/requests/'.$request, ['yes' => true]);
        self::assertSame('Парк APEC', $this->call('tim', 'GET', self::EVENT.$id)['place']['name']);
        self::assertContains('accepted', $this->letters('tim'));
        $this->call('author', 'POST', self::EVENT.$id.'/cancel');
        self::assertContains('cancelled', $this->letters('tim'));
        $this->refuse('tim', 'DELETE', self::EVENT.$id.'/participation', 409, 'event_cancelled');
    }

    public function testTheServerKeepsTheLimitsOfAnEvent(): void
    {
        $this->refuse('guest', 'POST', self::CITY, 401, 'sign_in_required', $this->input());
        $this->signIn('author');
        $try = fn (int $status, string $code, array $input) => $this->refuse('author', 'POST', self::CITY, $status, $code, $input);
        $try(422, 'time_too_early', $this->input(start: '+100 minutes'));
        $try(422, 'time_too_late', $this->input(start: '+15 days'));
        $try(422, 'time_invalid', $this->input(['date' => '2026-02-30']));
        $try(422, 'title_unreadable', $this->input(['title' => 'ывапролд!!1']));
        $try(422, 'about_unreadable', $this->input(['about' => 'аааааа']));
        $try(422, 'title_unkind', $this->input(['title' => 'Смерть мигрантам']));
        $try(422, 'about_unkind', $this->input(['about' => 'Я тебя ненавижу, пусть ты сдохнешь мразь!']));
        $try(422, 'place_unkind', $this->input(['place' => 'Кафе, где бьют пидоров']));
        self::assertSame([], $this->call('author', 'GET', self::CITY)['events']);
        $this->refuse('author', 'PATCH', '/api/v2/me', 422, 'name_unkind', ['name' => 'Мразь']);
        $try(422, 'place_outside', $this->input(['lat' => 21.03, 'lng' => 105.85]));
        $try(422, 'place_outside', $this->input(['lat' => null]));
        $try(422, 'kind_unknown', $this->input(['kind' => 'casino']));
        $try(422, 'picture_unknown', $this->input(['picture' => 'cat']));
        $try(422, 'photo_not_found', $this->input(['photo' => '018f0000-0000-7000-8000-000000000000']));
        $try(422, 'http_422', $this->input(['title' => str_repeat('Го ', 30)]));
        $this->create('author', array_intersect_key($this->input(start: '+110 minutes'), ['date' => 1, 'time' => 1]));
    }

    public function testLikesAndCommentsBelongToPeopleWithAccounts(): void
    {
        $this->signIn('author');
        $id = $this->create('author');
        $this->refuse('guest', 'PUT', self::EVENT.$id.'/like', 401, 'sign_in_required');
        $this->signIn('tim');
        $this->call('tim', 'PUT', self::EVENT.$id.'/like');
        self::assertSame(1, $this->call('tim', 'PUT', self::EVENT.$id.'/like')['card']['likes']);
        self::assertSame(0, $this->call('tim', 'DELETE', self::EVENT.$id.'/like')['card']['likes']);
        $this->refuse('tim', 'POST', self::EVENT.$id.'/comments', 422, 'comment_unkind', ['text' => 'Ты урод']);
        $this->refuse('author', 'PUT', self::EVENT.$id.'/how', 422, 'how_unkind', ['kind' => 'look', 'value' => 'В панамке. Иди нахуй']);
        // A person who reports an insult has to quote it.
        $this->call('tim', 'POST', self::EVENT.$id.'/reports', ['reason' => 'Пишет мне: сдохни, мразь']);
        for ($i = 0; $i < 6; ++$i) {
            $this->call('tim', 'POST', self::EVENT.$id.'/comments', ['text' => 'Беру кофе '.$i]);
        }
        $this->refuse('tim', 'POST', self::EVENT.$id.'/comments', 429, 'too_many_comments', ['text' => 'Ещё']);
        $talk = $this->call('author', 'GET', self::EVENT.$id)['talk'];
        self::assertSame([6, 'Беру кофе 0', false], [count($talk), $talk[0]['text'], $talk[0]['mine']]);
        self::assertSame([null, 6], [$this->call('guest', 'GET', self::EVENT.$id)['talk'], $this->call('guest', 'GET', self::CITY)['events'][0]['comments']]);
        $this->call('tim', 'POST', self::EVENT.$id.'/reports', ['reason' => 'Реклама']);
        self::assertSame(1, (int) $this->db->fetchOne('SELECT count(*) FROM event_reports WHERE event_id=?', [$id]));
    }

    private function upload(string $who, string $bytes, int $status = 200): ?string
    {
        $this->last = $this->app->handle(Request::create('/api/v2/photos', 'POST', cookies: $this->cookies[$who] ?? [], server: ['CONTENT_TYPE' => 'image/jpeg'], content: $bytes));
        self::assertSame($status, $this->last->getStatusCode(), (string) $this->last->getContent());

        return json_decode((string) $this->last->getContent(), true, flags: JSON_THROW_ON_ERROR)['id'] ?? null;
    }

    public function testPhotosOpenOnlyToThoseTheyAreFor(): void
    {
        $jpeg = (string) base64_decode('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', true);
        $this->upload('guest', $jpeg, 401);
        $this->signIn('author');
        $this->upload('author', 'GIF89a', 422);
        $cover = $this->upload('author', $jpeg);
        $hint = $this->upload('author', $jpeg);
        $this->call('guest', 'GET', '/api/v2/photos/'.$cover, status: 404);
        $id = $this->create('author', ['photo' => $cover]);
        self::assertSame('/api/v2/photos/'.$cover, $this->call('guest', 'GET', self::CITY)['events'][0]['photo']);
        $this->call('guest', 'GET', '/api/v2/photos/'.$cover);
        self::assertSame(['image/jpeg', 'nosniff'], [$this->last->headers->get('Content-Type'), $this->last->headers->get('X-Content-Type-Options')]);
        $this->db->executeStatement('UPDATE photos SET approved=false WHERE id=?', [$cover]);
        self::assertNull($this->call('guest', 'GET', self::CITY)['events'][0]['photo'], 'An unchecked photo is for the author only.');
        self::assertNotNull($this->call('author', 'GET', self::CITY)['events'][0]['photo']);

        $this->signIn('tim');
        $this->refuse('tim', 'POST', self::CITY, 422, 'photo_not_found', $this->input(['photo' => $cover]));
        $this->call('author', 'PUT', self::EVENT.$id.'/how', ['kind' => 'photo', 'photo' => $hint]);
        $this->call('tim', 'GET', '/api/v2/photos/'.$hint, status: 404);
        $this->call('tim', 'PUT', self::EVENT.$id.'/participation');
        $this->call('tim', 'GET', '/api/v2/photos/'.$hint);
        $this->db->executeStatement("UPDATE events SET starts_at=now()-interval '2 days' WHERE id=?", [$id]);
        $tend = self::getContainer()->get(AfterMeetings::class);
        self::assertInstanceOf(AfterMeetings::class, $tend);
        self::assertSame(['asked' => 1, 'photos' => 1], $tend());
        self::assertSame(['asked' => 0, 'photos' => 0], $tend());
        $this->call('tim', 'GET', '/api/v2/photos/'.$hint, status: 404);
    }

    public function testAnotherSiteCannotActForAVisitor(): void
    {
        $this->signIn('author');
        foreach (['http://evil.example' => 403, 'http://localhost' => 200] as $origin => $status) {
            $request = Request::create('/api/v2/session', 'DELETE', cookies: [Browser::SESSION => $this->cookies['author'][Browser::SESSION]], server: ['HTTP_ORIGIN' => $origin]);
            self::assertSame($status, $this->app->handle($request)->getStatusCode());
        }
    }
}
