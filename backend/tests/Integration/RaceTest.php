<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\Service\Auth\Secrets;
use App\Tests\Fixtures\LegalStubs;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\DriverManager;
use Doctrine\DBAL\Tools\DsnParser;
use PHPUnit\Framework\TestCase;

/**
 * Two requests at the same moment. Every request is a separate process, so nothing here can be rolled back:
 * the test has a database of its own. The test holds the row both requests need until both of them wait for it.
 * A request that takes no lock finishes earlier, and the test fails.
 */
final class RaceTest extends TestCase
{
    private const string DATABASE = '_race';
    private const string EVENTS = '/api/v2/ru/cities/da-nang/events';

    private static Connection $db;
    private static int $people = 0;

    public static function setUpBeforeClass(): void
    {
        foreach ([
            'doctrine:database:drop --force --if-exists', 'doctrine:database:create', 'doctrine:migrations:migrate',
            'doctrine:fixtures:load --append --group=AppFixtures', 'vaxe:city-config:import da-nang',
        ] as $command) {
            exec(self::environment().' '.PHP_BINARY.' bin/console '.$command.' --no-interaction 2>&1', $output, $code);
            self::assertSame(0, $code, $command.': '.implode("\n", $output));
        }
        $url = (string) preg_replace('~/(\w+)\?~', '/$1_test'.self::DATABASE.'?', $_ENV['DATABASE_URL']);
        self::$db = DriverManager::getConnection((new DsnParser(['postgresql' => 'pdo_pgsql']))->parse($url));
        LegalStubs::publish(self::$db);
    }

    public static function tearDownAfterClass(): void
    {
        self::$db->close();
        exec(self::environment().' '.PHP_BINARY.' bin/console doctrine:database:drop --force --if-exists --no-interaction 2>&1');
    }

    private static function environment(): string
    {
        return 'cd '.escapeshellarg(dirname(__DIR__, 2)).' && APP_ENV=test VAXE_DEMO=1 XDEBUG_MODE=off TEST_TOKEN='.self::DATABASE;
    }

    /** @return array{id: string, token: string} */
    private function person(bool $accepted = true): array
    {
        $number = ++self::$people;
        $id = sprintf('018f0000-0000-7000-8000-%012d', $number);
        self::$db->executeStatement("INSERT INTO accounts(id,name,email,locale) VALUES(?,'Аня',?,'ru')", [$id, $number.'@example.com']);
        self::$db->executeStatement(
            "INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES(?,?,now()+interval '1 day')",
            [(new Secrets())->hash('token-'.$number), $id],
        );
        if ($accepted) {
            self::$db->executeStatement(<<<'SQL'
                INSERT INTO account_consents(id,account_id,code,version,locale,accepted_at)
                SELECT gen_random_uuid(),?,code,version,locale,now() FROM legal_documents WHERE locale='ru'
                SQL, [$id]);
        }

        return ['id' => $id, 'token' => 'token-'.$number];
    }

    /** @return array<string, mixed> */
    private function event(): array
    {
        $at = new \DateTimeImmutable('+1 day', new \DateTimeZone('Asia/Ho_Chi_Minh'));

        return [
            'requestId' => sprintf('%08x-0000-4000-8000-000000000000', random_int(0, 0xFFFFFFFF)),
            'kind' => 'games', 'title' => 'Го на настолки', 'about' => 'Игры с меня, правила объясню.',
            'date' => $at->format('Y-m-d'), 'time' => $at->format('H:i'),
            'place' => 'Парк APEC', 'lat' => 16.0586, 'lng' => 108.2233, 'picture' => 'dice',
        ];
    }

    /**
     * @param 'accounts'|'events' $table
     * @param list<array{string, string, string, array<string, mixed>}> $requests token, method, path and body
     *
     * @return list<array{status: int, body: array<string, mixed>}>
     */
    private function atOnce(string $table, string $row, array $requests): array
    {
        self::$db->beginTransaction();
        self::$db->fetchOne("SELECT 1 FROM $table WHERE id=? FOR UPDATE", [$row]);
        $running = [];
        foreach ($requests as [$token, $method, $path, $body]) {
            $command = array_map(escapeshellarg(...), [PHP_BINARY, 'tests/Fixtures/act.php', $token, $method, $path, json_encode($body, JSON_THROW_ON_ERROR)]);
            $process = proc_open(self::environment().' '.implode(' ', $command), [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
            self::assertIsResource($process);
            $running[] = [$process, $pipes];
        }
        $deadline = microtime(true) + 10;
        do {
            usleep(20000);
            // Inside a transaction the list of connections is a snapshot.
            self::$db->executeQuery('SELECT pg_stat_clear_snapshot()');
            $waiting = (int) self::$db->fetchOne("SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock'");
        } while ($waiting < count($requests) && microtime(true) < $deadline);
        self::$db->rollBack();
        $answers = [];
        foreach ($running as [$process, $pipes]) {
            $answer = (string) stream_get_contents($pipes[1]);
            $errors = (string) stream_get_contents($pipes[2]);
            proc_close($process);
            self::assertJson($answer, $errors);
            $answers[] = json_decode($answer, true, flags: JSON_THROW_ON_ERROR);
        }
        self::assertSame(count($requests), $waiting, 'Every request has to wait for the row: '.json_encode($answers));

        return $answers;
    }

    public function testADoubleClickOnCreateMakesOneEvent(): void
    {
        $author = $this->person();
        $click = [$author['token'], 'POST', self::EVENTS, $this->event()];
        [$first, $second] = $this->atOnce('accounts', $author['id'], [$click, $click]);
        self::assertSame([200, 200], [$first['status'], $second['status']]);
        self::assertSame($first['body']['card']['id'], $second['body']['card']['id']);
        self::assertSame(1, (int) self::$db->fetchOne('SELECT count(*) FROM events WHERE author_id=?', [$author['id']]));
    }

    public function testTwoTabsOfANewcomerMakeOneEvent(): void
    {
        $author = $this->person();
        $answers = $this->atOnce('accounts', $author['id'], [
            [$author['token'], 'POST', self::EVENTS, $this->event()],
            [$author['token'], 'POST', self::EVENTS, $this->event()],
        ]);
        $statuses = array_column($answers, 'status');
        sort($statuses);
        self::assertSame([200, 409], $statuses);
        self::assertContains('first_event_unfinished', array_column(array_column($answers, 'body'), 'code'));
    }

    public function testTwoPeopleWhoJoinTogetherAreOnePieceOfNews(): void
    {
        [$id] = $this->published();
        $answers = $this->atOnce('events', $id, array_map(
            static fn (array $person): array => [$person['token'], 'PUT', '/api/v2/ru/events/'.$id.'/participation', []],
            [$this->person(), $this->person()],
        ));
        self::assertSame([200, 200], array_column($answers, 'status'));
        self::assertSame(2, (int) self::$db->fetchOne("SELECT count(*) FROM event_participants WHERE event_id=? AND status='going'", [$id]));
        self::assertSame(['first'], self::$db->fetchFirstColumn('SELECT kind FROM letters WHERE event_id=?', [$id]));
    }

    public function testNobodyGoesToACancelledEventWithoutALetter(): void
    {
        [$id, $author] = $this->published();
        $guest = $this->person();
        [$cancelled, $joined] = $this->atOnce('events', $id, [
            [$author['token'], 'POST', '/api/v2/ru/events/'.$id.'/cancel', []],
            [$guest['token'], 'PUT', '/api/v2/ru/events/'.$id.'/participation', []],
        ]);
        self::assertSame(200, $cancelled['status']);
        self::assertContains($joined['status'], [200, 409]);
        self::assertSame(
            $joined['status'] === 200 ? 1 : 0,
            (int) self::$db->fetchOne("SELECT count(*) FROM letters WHERE event_id=? AND kind='cancelled'", [$id]),
        );
    }

    public function testTwoTabsAcceptTheDocumentsOnce(): void
    {
        $person = $this->person(false);
        $accept = [$person['token'], 'PUT', '/api/v2/me/consents', ['locale' => 'ru', 'consents' => [['code' => 'terms', 'version' => 1], ['code' => 'data', 'version' => 1]]]];
        self::assertSame([200, 200], array_column($this->atOnce('accounts', $person['id'], [$accept, $accept]), 'status'));
        self::assertSame(2, (int) self::$db->fetchOne('SELECT count(*) FROM account_consents WHERE account_id=?', [$person['id']]));
        self::assertSame(1, (int) self::$db->fetchOne("SELECT count(*) FROM letters l JOIN accounts a ON a.email=l.email WHERE a.id=? AND l.kind='welcome'", [$person['id']]));
    }

    /** @return array{string, array{id: string, token: string}} */
    private function published(): array
    {
        $author = $this->person();
        $id = sprintf('018f0000-0000-7000-9000-%012d', self::$people);
        self::$db->executeStatement(<<<'SQL'
            INSERT INTO events(id,request_id,locality_id,author_id,kind,title,about,local_date,local_time,time_zone,starts_at,place,picture,status,created_at)
            SELECT ?,gen_random_uuid(),id,?,'games','Го на настолки','',current_date+1,'12:00',time_zone,now()+interval '1 day','Парк','dice','published',now()
            FROM localities WHERE slug='da-nang'
            SQL, [$id, $author['id']]);

        return [$id, $author];
    }
}
