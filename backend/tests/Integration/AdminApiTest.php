<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\DataFixtures\AppFixtures;
use App\Http\AdminGuard;
use App\Service\AdminAccess;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\HttpKernelInterface;
use Symfony\Component\Routing\RouterInterface;

final class AdminApiTest extends KernelTestCase
{
    private const string API = '/api/admin/v1';
    private const string KEY = 'test-only-admin-key';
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
    }

    protected function tearDown(): void
    {
        if ($this->em->getConnection()->isTransactionActive()) {
            $this->em->getConnection()->rollBack();
        }
        parent::tearDown();
    }

    private function send(string $path, int $status, ?string $cookie = null, ?string $token = null): Response
    {
        $request = Request::create(
            self::API.$path,
            $token === null ? 'GET' : 'POST',
            content: $token === null ? null : json_encode(['token' => $token], JSON_THROW_ON_ERROR),
        );
        if ($token !== null) {
            $request->headers->set('Content-Type', 'application/json');
        }
        if ($cookie !== null) {
            $request->cookies->set(AdminGuard::COOKIE, $cookie);
        }
        $response = $this->app->handle($request);
        self::assertSame($status, $response->getStatusCode(), (string) $response->getContent());
        self::assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));

        return $response;
    }

    /** @return array<string, mixed> */
    private function data(Response $response): array
    {
        return json_decode((string) $response->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    public function testEveryAdminRouteExceptTheSignInIsClosed(): void
    {
        $router = self::getContainer()->get('router');
        self::assertInstanceOf(RouterInterface::class, $router);
        $closed = 0;
        foreach ($router->getRouteCollection() as $route) {
            if (!str_starts_with($route->getPath(), '/api/admin/')) {
                continue;
            }
            self::assertStringStartsWith('App\\Controller\\Admin\\', $route->getDefault('_controller'));
            if ($route->getMethods() === ['GET']) {
                $path = str_replace([self::API, '{city}'], ['', 'da-nang'], $route->getPath());
                self::assertSame(['code' => 'unauthorized'], $this->data($this->send($path, 401)));
                ++$closed;
            }
        }
        self::assertGreaterThan(1, $closed);
    }

    public function testTheKeyOpensAnHttpOnlySession(): void
    {
        self::assertSame([], $this->send('/session', 401, token: 'wrong')->headers->getCookies());
        self::assertNotSame('', $_ENV['DOCS_API_KEY'] ?? '');
        $this->send('/session', 401, token: $_ENV['DOCS_API_KEY']);
        $this->send('/session', 422, token: '');
        $response = $this->send('/session', 200, token: self::KEY);
        [$cookie] = $response->headers->getCookies();
        self::assertTrue($cookie->isHttpOnly());
        self::assertSame(['strict', '/api/admin'], [$cookie->getSameSite(), $cookie->getPath()]);
        self::assertSame(['expiresAt'], array_keys($this->data($response)));

        $cities = $this->data($this->send('/cities', 200, $cookie->getValue()))['items'];
        self::assertContains(['slug' => 'da-nang', 'name' => 'Дананг', 'open' => true, 'version' => 0], $cities);
    }

    public function testAnEditorSeesAClosedCity(): void
    {
        $cookie = $this->cookie('now');
        $db = $this->em->getConnection();
        $db->executeStatement("SET LOCAL vaxe.reason='test'");
        $db->executeStatement("UPDATE localities SET is_listed=false WHERE slug='da-nang'");
        $db->executeStatement("INSERT INTO city_configs(locality_id,config) SELECT id,'{\"scene\":null}' FROM localities WHERE slug='da-nang'");
        $data = $this->data($this->send('/cities/da-nang/config', 200, $cookie));
        self::assertSame([false, 1, ['scene' => null]], [$data['open'], $data['version'], $data['config']]);
        self::assertMatchesRegularExpression('/^\d{4}-\d\d-\d\dT[\d:]{8}Z$/', $data['updatedAt']);
        self::assertNull($this->data($this->send('/cities/nha-trang/config', 200, $cookie))['config']);
        self::assertSame(['code' => 'city_not_found'], $this->data($this->send('/cities/atlantis/config', 404, $cookie)));
    }

    public function testExpiredAndForgedSessionsAreRejected(): void
    {
        foreach ([$this->cookie('-13 hours'), $this->cookie('now', 'other-key'), '9999999999.'.str_repeat('0', 64), 'x'] as $cookie) {
            $this->send('/cities', 401, $cookie);
        }
    }

    public function testAnEmptyKeyOpensNothing(): void
    {
        $access = new AdminAccess('', new MockClock());
        self::assertFalse($access->enabled());
        self::assertNull($access->open(''));
        self::assertFalse($access->accepts($this->cookie('now', ' ')));
    }

    public function testTheKeyOfTheKnowledgeBaseDoesNotReplaceAMissingOne(): void
    {
        $keys = [$_ENV['ADMIN_KEY'], $_SERVER['ADMIN_KEY']];
        $this->em->getConnection()->rollBack();
        self::ensureKernelShutdown();
        try {
            $_ENV['ADMIN_KEY'] = $_SERVER['ADMIN_KEY'] = '';
            $this->app = self::bootKernel();
            $this->send('/session', 404, token: $_ENV['DOCS_API_KEY']);
            $this->send('/cities', 404);
        } finally {
            [$_ENV['ADMIN_KEY'], $_SERVER['ADMIN_KEY']] = $keys;
        }
    }

    private function cookie(string $time, string $key = self::KEY): string
    {
        return (new AdminAccess($key, new MockClock($time)))->open($key)->cookie ?? '';
    }
}
