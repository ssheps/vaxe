<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Integration;

use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\HttpKernelInterface;
use Symfony\Component\Routing\RouterInterface;

final class DocumentApiTest extends KernelTestCase
{
    private const string API = '/api/docs/v1';
    private const string UNKNOWN = '00000000-0000-7000-8000-000000000000';
    private HttpKernelInterface $app;
    private Connection $db;

    protected function setUp(): void
    {
        $this->app = self::bootKernel();
        $db = self::getContainer()->get('doctrine.dbal.docs_connection');
        self::assertInstanceOf(Connection::class, $db);
        $this->db = $db;
        self::assertMatchesRegularExpression('/^vaxe_doc_test\d*$/', $this->string($db->fetchOne('SELECT current_database()')));
        $db->beginTransaction();
    }

    protected function tearDown(): void
    {
        while (isset($this->db) && $this->db->isTransactionActive()) {
            $this->db->rollBack();
        }
        parent::tearDown();
    }

    /**
     * @param array<mixed>|string|null $body
     * @param array<string, string> $headers
     */
    private function send(string $method, string $path, array|string|null $body = null, array $headers = ['Authorization' => 'Bearer test-only-key']): Response
    {
        $request = Request::create(self::API.$path, $method, content: is_array($body) ? json_encode($body, JSON_THROW_ON_ERROR) : $body);
        if ($body !== null) {
            $request->headers->set('Content-Type', 'application/json');
        }
        foreach ($headers as $name => $value) {
            $name === 'Cookie' ? $request->cookies->set('vaxe-docs-session', $value) : $request->headers->set($name, $value);
        }
        $response = $this->app->handle($request);
        $text = str_starts_with($path, '/text') && $response->getStatusCode() === 200;
        self::assertSame($text ? 'text/markdown; charset=UTF-8' : 'application/json', $response->headers->get('Content-Type'));
        self::assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));

        return $response;
    }

    /**
     * @param array<mixed>|string|null $body
     * @return array<array-key, mixed>
     */
    private function call(string $method, string $path, array|string|null $body = null, int $status = 200): array
    {
        $response = $this->send($method, $path, $body);
        self::assertSame($status, $response->getStatusCode(), (string) $response->getContent());
        $data = json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }

    private function string(mixed $value): string
    {
        self::assertIsString($value);

        return $value;
    }

    /** @param array<string, mixed> $fields */
    private function create(string $slug, array $fields = []): string
    {
        return $this->string($this->call('POST', '/documents', ['slug' => $slug, 'title' => $slug, ...$fields])['id'] ?? null);
    }

    /** @return list<mixed> */
    private function slugs(string $query = ''): array
    {
        $items = $this->call('GET', '/documents'.$query)['items'];
        self::assertIsArray($items);

        return array_column($items, 'slug');
    }

    public function testEveryRouteExceptSignInRequiresAccess(): void
    {
        $router = self::getContainer()->get(RouterInterface::class);
        self::assertInstanceOf(RouterInterface::class, $router);
        $checked = 0;
        foreach ($router->getRouteCollection() as $route) {
            if (!str_starts_with($this->string($route->getDefault('_controller')), 'Vaxe\\Documents\\')) {
                continue;
            }
            $path = str_replace([self::API, '{id}', '{version}', '{address}'], ['', self::UNKNOWN, '1', 'rules'], $route->getPath());
            foreach ([[], ['Authorization' => 'Bearer wrong'], ['Cookie' => '9999999999.'.str_repeat('0', 64)]] as $headers) {
                $response = $this->send($route->getMethods()[0], $path, $path === '/session' ? ['token' => 'wrong'] : null, $headers);
                self::assertSame(401, $response->getStatusCode(), $path);
                self::assertSame('{"code":"unauthorized","fields":[]}', $response->getContent());
            }
            ++$checked;
        }
        self::assertSame(12, $checked);
    }

    public function testEmptyKeyHidesTheWholeApi(): void
    {
        $key = $_ENV['DOCS_API_KEY'];
        $_ENV['DOCS_API_KEY'] = $_SERVER['DOCS_API_KEY'] = '';
        try {
            foreach ([['GET', '/documents', null], ['POST', '/session', ['token' => 'test-only-key']]] as [$method, $path, $body]) {
                self::assertSame(404, $this->send($method, $path, $body)->getStatusCode());
            }
        } finally {
            $_ENV['DOCS_API_KEY'] = $_SERVER['DOCS_API_KEY'] = $key;
        }
    }

    public function testBrowserSessionUsesAProtectedCookie(): void
    {
        $response = $this->send('POST', '/session', ['token' => 'test-only-key'], []);
        $cookie = $response->headers->getCookies()[0];

        self::assertTrue($cookie->isHttpOnly());
        self::assertSame('strict', $cookie->getSameSite());
        self::assertStringNotContainsString((string) $cookie->getValue(), (string) $response->getContent());
        self::assertSame(200, $this->send('GET', '/tags', headers: ['Cookie' => (string) $cookie->getValue()])->getStatusCode());
    }

    public function testDocumentLifecycle(): void
    {
        $root = $this->create('rules');
        $created = $this->call('POST', '/documents', [
            'slug' => 'backend', 'title' => 'Бэкенд', 'body' => "# PHP\n", 'parentId' => $root,
            'type' => 'rule', 'status' => 'active', 'position' => 2, 'tags' => ['php', 'api'],
        ]);
        $id = $this->string($created['id']);
        self::assertSame(['api', 'php'], $created['tags']);
        self::assertSame($created, $this->call('GET', '/documents/'.$id));

        $change = ['slug' => 'backend', 'title' => 'Сервер', 'body' => 'v2', 'parentId' => null, 'status' => 'obsolete', 'tags' => ['php']];
        $updated = $this->call('PUT', '/documents/'.$id, ['version' => 1, 'document' => $change]);
        self::assertSame([2, 'Сервер', null, 'page', ['php']], [$updated['version'], $updated['title'], $updated['parentId'], $updated['type'], $updated['tags']]);
        self::assertSame('version_conflict', $this->call('PUT', '/documents/'.$id, ['version' => 1, 'document' => $change], 409)['code']);

        $revisions = $this->call('GET', "/documents/$id/revisions")['items'];
        self::assertIsArray($revisions);
        self::assertSame([2, 1], array_column($revisions, 'version'));
        $first = $this->call('GET', "/documents/$id/revisions/1");
        self::assertSame(["# PHP\n", $root, ['api', 'php']], [$first['body'], $first['parentId'], $first['tags']]);

        self::assertSame([['code' => 'php', 'documents' => 1]], $this->call('GET', '/tags')['items']);
        self::assertNotNull($this->call('POST', "/documents/$id/archive", ['version' => 2])['archivedAt']);
        self::assertSame([], $this->call('GET', '/tags')['items']);
        self::assertSame(['rules'], $this->slugs());
        self::assertSame(['backend'], $this->slugs('?archived=true'));
        self::assertNull($this->call('POST', "/documents/$id/restore", ['version' => 3])['archivedAt']);
    }

    public function testListFiltersEscapesSearchAndKeepsAStableOrder(): void
    {
        $this->create('second', ['position' => 2, 'tags' => ['php', 'api'], 'body' => '100% coverage', 'status' => 'active']);
        $this->create('first', ['position' => 1, 'tags' => ['php'], 'type' => 'spec']);
        $this->create('third', ['position' => 2, 'body' => '100 percent']);

        self::assertSame(['first', 'second', 'third'], $this->slugs());
        self::assertSame(['first', 'second'], $this->slugs('?tag=php'));
        self::assertSame(['second'], $this->slugs('?q=100%25'));
        self::assertSame(['second'], $this->slugs('?q=COVERAGE'));
        self::assertSame(['second'], $this->slugs('?status=active'));
        self::assertSame(['first'], $this->slugs('?type=spec'));
        self::assertSame([], $this->slugs('?q=missing'));
        $page = $this->call('GET', '/documents?limit=1&offset=1');
        self::assertSame(3, $page['total']);
        self::assertSame(['second'], $this->slugs('?limit=1&offset=1'));
    }

    public function testTextOutlineSearchAndReading(): void
    {
        $root = $this->create('rules', ['title' => 'Правила', 'status' => 'active', 'position' => 1]);
        $id = $this->create('database', ['title' => 'Миграции', 'parentId' => $root, 'body' => "## Часовой пояс\n\nВремя хранится в UTC, поле `created_at`.", 'status' => 'active']);
        $this->create('old-database', ['title' => 'Старые миграции', 'status' => 'obsolete']);
        $hidden = $this->create('hidden', ['title' => 'Скрытые миграции', 'status' => 'active']);
        $this->call('POST', "/documents/$hidden/archive", ['version' => 1]);
        $text = fn (string $path): string => (string) $this->send('GET', '/text'.$path)->getContent();

        self::assertSame("- old-database: Старые миграции [устарело]\n- rules: Правила\n  - database: Миграции\n", $text(''));
        self::assertSame($text('/database'), $text('/'.$id));
        $unknown = '[Нет](?id='.self::UNKNOWN.')';
        $this->create('links', ['title' => 'Ссылки', 'body' => "[База](?id=$id), $unknown"]);
        self::assertStringEndsWith("\n\n[База](database), $unknown\n", $text('/links'));
        self::assertStringContainsString('[База], [Нет]', $text('?q='.rawurlencode('ссылка')));
        self::assertMatchesRegularExpression('/^# Миграции\n\ndatabase · действует · версия 1 от \d{4}-\d\d-\d\d\n\n## Часовой пояс\n\n.+created_at`\.\n$/us', $text('/database'));
        self::assertStringContainsString('следовать нельзя', $text('/hidden'));

        // Another word form, words from different places, a partial match and an exact fragment. Obsolete goes last.
        self::assertMatchesRegularExpression('/^- database: .+\n- old-database: [^\n]+\n$/us', $text('?q='.rawurlencode('миграция')));
        self::assertStringStartsWith('- database: ', $text('?q='.rawurlencode('часового пояса utc')));
        self::assertStringStartsWith('- database: ', $text('?q='.rawurlencode('часовой пояс ханоя')));
        self::assertStringStartsWith('Ничего не найдено', $text('?q='.rawurlencode('часовой город страна')));
        self::assertStringStartsWith('- database: ', $text('?q='.rawurlencode('миграции города страны области')));
        self::assertStringStartsWith('- database: ', $text('?q=eated_a'));
        foreach (['100%25', '%25', '%22', rawurlencode("missing & | ! ' \\")] as $odd) {
            self::assertStringStartsWith('Ничего не найдено', $text('?q='.$odd));
        }
        self::assertSame('document_not_found', $this->call('GET', '/text/missing', status: 404)['code']);
        self::assertSame(['q'], $this->call('GET', '/text?q='.str_repeat('a', 201), status: 422)['fields']);
    }

    public function testInvalidInputIsRejectedWithFieldNames(): void
    {
        $valid = ['slug' => 'ok', 'title' => 'Ok'];
        foreach ([
            'slug' => ['slug' => 'Плохой slug'],
            'title' => ['title' => '  '],
            'parentId' => ['parentId' => 'root'],
            'tags[0]' => ['tags' => ['Bad Tag']],
            'tags' => ['tags' => ['php', 'php']],
            'position' => ['position' => -1],
            'status' => ['status' => 'unknown'],
            'body' => ['body' => str_repeat('я', 200001)],
            'owner' => ['owner' => 'me'],
        ] as $field => $change) {
            $problem = $this->call('POST', '/documents', [...$valid, ...$change], 422);
            self::assertSame(['code' => 'invalid_input', 'fields' => [$field]], $problem);
        }
        foreach (['tags[0]' => [null], 'tags[1]' => ['php', 1], 'tags' => ['x' => 'php']] as $field => $tags) {
            self::assertSame([$field], $this->call('POST', '/documents', [...$valid, 'tags' => $tags], 422)['fields']);
        }
        self::assertSame('malformed_request', $this->call('POST', '/documents', '{', 400)['code']);
        self::assertSame('invalid_input', $this->call('GET', '/documents?limit=201', status: 422)['code']);
        self::assertSame(415, $this->send('POST', '/documents', '{}', ['Authorization' => 'Bearer test-only-key', 'Content-Type' => 'text/plain'])->getStatusCode());
        self::assertSame([], $this->slugs());
    }

    public function testRefusalsHaveStableCodes(): void
    {
        $parent = $this->create('parent');
        $this->create('child', ['parentId' => $parent]);
        $same = ['slug' => 'parent', 'title' => 'Parent'];

        self::assertSame('slug_taken', $this->call('POST', '/documents', $same, 409)['code']);
        self::assertSame('document_cycle', $this->call('PUT', '/documents/'.$parent, ['version' => 1, 'document' => [...$same, 'parentId' => $parent]], 422)['code']);
        self::assertSame('parent_unavailable', $this->call('POST', '/documents', ['slug' => 'x', 'title' => 'x', 'parentId' => self::UNKNOWN], 422)['code']);
        self::assertSame('document_has_children', $this->call('POST', "/documents/$parent/archive", ['version' => 1], 409)['code']);
        self::assertSame('document_not_found', $this->call('GET', '/documents/'.self::UNKNOWN, status: 404)['code']);
        self::assertSame('revision_not_found', $this->call('GET', "/documents/$parent/revisions/9", status: 404)['code']);
    }

    public function testDocumentsAreStoredOutsideTheProductDatabase(): void
    {
        $product = self::getContainer()->get('doctrine.dbal.default_connection');
        self::assertInstanceOf(Connection::class, $product);
        self::assertNull($product->fetchOne("SELECT to_regclass('documents')"));
    }
}
