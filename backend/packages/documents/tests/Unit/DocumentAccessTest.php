<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;
use Vaxe\Documents\Service\DocumentAccess;

final class DocumentAccessTest extends TestCase
{
    public function testEmptyKeyTurnsEverythingOff(): void
    {
        $access = new DocumentAccess('', new MockClock());

        self::assertFalse($access->enabled());
        self::assertFalse($access->accepts(''));
        self::assertNull($access->open(''));
        self::assertFalse($access->acceptsSession('9999999999.'.hash_hmac('sha256', 'documents-session:9999999999', '')));
    }

    public function testSessionExpiresAndCannotBeForged(): void
    {
        $clock = new MockClock('2026-12-20T10:00:00Z');
        $access = new DocumentAccess('key', $clock);
        self::assertNull($access->open('other'));
        $session = $access->open('key');
        self::assertNotNull($session);

        self::assertTrue($access->acceptsSession($session->cookie));
        self::assertStringNotContainsString($session->cookie, (string) json_encode($session));
        self::assertFalse($access->acceptsSession(($session->expiresAt + 1).strstr($session->cookie, '.')));
        self::assertFalse($access->acceptsSession('key'));
        self::assertFalse(new DocumentAccess('rotated', $clock)->acceptsSession($session->cookie));
        $clock->sleep(43200);
        self::assertFalse($access->acceptsSession($session->cookie));
    }
}
