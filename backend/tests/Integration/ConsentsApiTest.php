<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\DataFixtures\AppFixtures;
use App\Dto\Browser;
use App\Dto\Member;
use App\Service\Auth\Secrets;
use App\Service\RemoveExpired;
use App\Tests\Fixtures\LegalStubs;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Exception\DriverException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\HttpKernelInterface;
use Symfony\Component\Routing\RouterInterface;

final class ConsentsApiTest extends KernelTestCase
{
    private const string TOKEN = 'session-of-anya';
    private const string CONSENTS = '/api/v2/me/consents';
    private const string NOBODY = '018f0000-0000-7000-8000-000000000000';
    private const array FIRST = [['code' => 'terms', 'version' => 1], ['code' => 'data', 'version' => 1]];

    private HttpKernelInterface $app;
    private Connection $db;
    private string $account = '018f0000-0000-7000-8000-000000000001';

    protected function setUp(): void
    {
        $this->app = self::bootKernel();
        $manager = self::getContainer()->get(EntityManagerInterface::class);
        self::assertInstanceOf(EntityManagerInterface::class, $manager);
        $this->db = $manager->getConnection();
        $this->db->beginTransaction();
        (new AppFixtures())->load($manager);
        $this->person($this->account, 'anya@example.com', "now()+interval '1 day'");
        $this->db->executeStatement(
            "INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES(?,?,now()+interval '1 day')",
            [(new Secrets())->hash(self::TOKEN), $this->account],
        );
    }

    protected function tearDown(): void
    {
        $this->db->rollBack();
        parent::tearDown();
    }

    private function person(string $id, string $email, string $expires): void
    {
        $this->db->executeStatement("INSERT INTO accounts(id,name,email,locale,expires_at) VALUES(?,'Аня',?,'ru',$expires)", [$id, $email]);
    }

    /**
     * @param array<string, mixed>|null $body
     *
     * @return array<string, mixed>
     */
    private function call(string $method, string $path, int $status = 200, ?array $body = null, bool $signed = true): array
    {
        $response = $this->app->handle(Request::create(
            $path,
            $method,
            cookies: $signed ? [Browser::SESSION => self::TOKEN] : [],
            server: $body === null ? [] : ['CONTENT_TYPE' => 'application/json'],
            content: $body === null ? null : json_encode($body, JSON_THROW_ON_ERROR),
        ));
        self::assertSame($status, $response->getStatusCode(), $method.' '.$path.': '.$response->getContent());

        return json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    /**
     * @param list<array{code: string, version: int}> $consents
     *
     * @return array<string, mixed>
     */
    private function accept(array $consents, int $status = 200): array
    {
        return $this->call('PUT', self::CONSENTS, $status, ['locale' => 'en', 'consents' => $consents]);
    }

    private function rows(string $table, string $where = 'true'): int
    {
        return (int) $this->db->fetchOne("SELECT count(*) FROM $table WHERE $where");
    }

    /** Looks at the controllers, so a new action is closed or explained here. */
    public function testEveryWriteOfAPersonIsClosedUntilTheyAccept(): void
    {
        LegalStubs::publish($this->db);
        $router = self::getContainer()->get('router');
        self::assertInstanceOf(RouterInterface::class, $router);
        $closed = $open = [];
        foreach ($router->getRouteCollection() as $route) {
            $controller = (string) $route->getDefault('_controller');
            if (!str_starts_with($controller, 'App\\Controller\\') || str_starts_with($controller, 'App\\Controller\\Admin\\') || $route->getMethods() === ['GET']) {
                continue;
            }
            $types = array_map(static fn (\ReflectionParameter $parameter): string => (string) $parameter->getType(), (new \ReflectionMethod($controller, '__invoke'))->getParameters());
            $name = substr((string) strrchr($controller, '\\'), 1);
            if (!in_array(Member::class, $types, true)) {
                $open[] = $name;
                continue;
            }
            $closed[] = $name;
            $path = strtr($route->getPath(), ['{locale}' => 'ru', '{city}' => 'da-nang', '{id}' => self::NOBODY, '{person}' => self::NOBODY]);
            foreach ($route->getMethods() as $method) {
                self::assertSame(['code' => 'consent_required'], $this->call($method, $path, 409, []), $name);
            }
        }
        sort($open);
        self::assertSame([
            'AcceptDocumentsController', 'ConfirmCodeController', 'ConsentController', 'FinishProviderController', 'NamePointController',
            'RenameController', 'ReportEventController', 'RequestCityController', 'ResolveLocationController', 'SearchPlacesController',
            'SendCodeController', 'SignOutController', 'StartProviderController',
        ], $open);
        foreach (['CreateEvent', 'JoinEvent', 'CommentEvent', 'LikeEvent', 'UploadPhoto'] as $name) {
            self::assertContains($name.'Controller', $closed);
        }
    }

    public function testConsentsAreKeptOnceWithTheLanguageAndFollowedByOneLetter(): void
    {
        LegalStubs::publish($this->db);
        self::assertSame(self::FIRST, $this->call('GET', '/api/v2/me')['mustAccept']);
        self::assertSame([], $this->call('GET', '/api/v2/me', signed: false)['mustAccept']);
        self::assertSame('sign_in_required', $this->call('PUT', self::CONSENTS, 401, ['locale' => 'ru', 'consents' => self::FIRST], false)['code']);

        self::assertSame([self::FIRST[1]], $this->accept([self::FIRST[0]])['mustAccept']);
        self::assertSame(0, $this->rows('letters'));
        self::assertSame([], $this->accept([self::FIRST[1]])['mustAccept']);
        $this->accept(self::FIRST);
        self::assertSame(2, $this->rows('account_consents', "locale='en' AND revoked_at IS NULL"));
        self::assertNull($this->db->fetchOne('SELECT expires_at FROM accounts WHERE id=?', [$this->account]));
        $letters = $this->db->fetchFirstColumn("SELECT body FROM letters WHERE kind='welcome'");
        self::assertCount(1, $letters);
        self::assertStringContainsString('/legal/terms/1', $letters[0]);
        self::assertStringContainsString('/legal/data/1', $letters[0]);
        self::assertStringNotContainsString('{', $letters[0]);
        self::assertSame('event_not_found', $this->call('PUT', '/api/v2/ru/events/'.self::NOBODY.'/like', 404)['code']);
    }

    public function testANewVersionIsAskedAgainWithoutASecondWelcome(): void
    {
        LegalStubs::publish($this->db);
        $this->accept(self::FIRST);
        LegalStubs::publish($this->db, 2);
        LegalStubs::publish($this->db, 3, '2999-01-01T00:00:00Z');
        $second = [['code' => 'terms', 'version' => 2], ['code' => 'data', 'version' => 2]];
        self::assertSame($second, $this->call('GET', '/api/v2/me')['mustAccept']);
        self::assertSame('consent_required', $this->call('PUT', '/api/v2/ru/events/'.self::NOBODY.'/like', 409)['code']);
        foreach ([1, 3, 9] as $version) {
            self::assertSame('consent_outdated', $this->accept([['code' => 'terms', 'version' => $version]], 409)['code']);
        }
        self::assertSame([], $this->accept($second)['mustAccept']);
        self::assertSame([4, 1], [$this->rows('account_consents'), $this->rows('letters')]);

        self::assertSame(2, $this->call('GET', '/api/v2/ru/legal/terms', signed: false)['version']);
        $old = $this->call('GET', '/api/v2/vi/legal/terms/1', signed: false);
        self::assertSame(['terms', 1, 'vi', 'terms 1 vi', 'Text of terms', '2026-12-01T00:00:00Z', true], array_values($old));
        foreach (['/3', '/9'] as $version) {
            self::assertSame('document_not_found', $this->call('GET', '/api/v2/ru/legal/terms'.$version, 404, signed: false)['code']);
        }
    }

    public function testWrongConsentsAreRefused(): void
    {
        LegalStubs::publish($this->db);
        foreach ([[], [['code' => 'ads', 'version' => 1]], [['code' => 'terms', 'version' => 0]], array_fill(0, 6, self::FIRST[0])] as $consents) {
            $this->accept($consents, 422);
        }
        $this->call('PUT', self::CONSENTS, 422, ['locale' => 'de', 'consents' => self::FIRST]);
        self::assertSame(0, $this->rows('account_consents'));
    }

    public function testWithoutDocumentsPeopleOnlyRead(): void
    {
        self::assertSame([], $this->call('GET', '/api/v2/me')['mustAccept']);
        self::assertSame('consent_unavailable', $this->call('PUT', '/api/v2/ru/events/'.self::NOBODY.'/like', 503)['code']);
        self::assertSame('consent_unavailable', $this->accept(self::FIRST, 503)['code']);
        self::assertSame('document_not_found', $this->call('GET', '/api/v2/ru/legal/terms', 404)['code']);
    }

    public function testAPublishedTextCannotBeChanged(): void
    {
        LegalStubs::publish($this->db);
        $this->db->executeStatement('SAVEPOINT before');
        foreach (["UPDATE legal_documents SET body='Other'", 'DELETE FROM legal_documents'] as $sql) {
            try {
                $this->db->executeStatement($sql);
                self::fail('The text has been changed.');
            } catch (DriverException $error) {
                self::assertStringContainsString('never changes', $error->getMessage());
            }
            $this->db->executeStatement('ROLLBACK TO SAVEPOINT before');
        }
    }

    public function testExpiredRecordsAndForgottenAccountsDisappear(): void
    {
        LegalStubs::publish($this->db);
        $old = '018f0000-0000-7000-8000-000000000002';
        $forgotten = '018f0000-0000-7000-8000-000000000003';
        $this->person($old, 'old@example.com', 'NULL');
        $this->person($forgotten, 'forgotten@example.com', "now()-interval '1 minute'");
        $this->db->executeStatement("INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES('gone',?,now()-interval '1 minute')", [$old]);
        foreach (['2 days', '1 minute'] as $age) {
            $this->db->executeStatement("INSERT INTO sign_in_codes(email,code_hash,created_at,expires_at) VALUES('a@b.c','x',now()-interval '$age',now())");
            $this->db->executeStatement("INSERT INTO letters(id,email,kind,subject,body,created_at) SELECT gen_random_uuid(),'a@b.c',kind,'s','b',now()-interval '$age' FROM unnest(ARRAY['code','met']) kind");
        }
        $clean = self::getContainer()->get(RemoveExpired::class);
        self::assertInstanceOf(RemoveExpired::class, $clean);
        self::assertSame(['codes' => 1, 'letters with codes' => 1, 'sessions' => 1, 'demo grants' => 0, 'accounts' => 1], $clean());
        self::assertSame([$this->account, $old], $this->db->fetchFirstColumn('SELECT id FROM accounts ORDER BY id'));
        self::assertSame(3, $this->rows('letters'));

        // Accepted on the last day: the account stays.
        $this->accept(self::FIRST);
        $this->db->executeStatement("UPDATE accounts SET created_at=now()-interval '9 days'");
        self::assertSame(0, $clean()['accounts']);
    }
}
