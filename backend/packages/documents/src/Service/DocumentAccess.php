<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Psr\Clock\ClockInterface;
use Vaxe\Documents\Dto\Session;

/**
 * One shared key until the admin area has real accounts. An empty key turns the API off.
 * Sessions are signed with the key, so replacing it revokes all of them.
 */
final readonly class DocumentAccess
{
    private const int SESSION_SECONDS = 43200;

    public function __construct(#[\SensitiveParameter] private string $key, private ClockInterface $clock)
    {
    }

    public function enabled(): bool
    {
        return $this->key !== '';
    }

    public function accepts(#[\SensitiveParameter] string $key): bool
    {
        return $this->enabled() && hash_equals($this->key, $key);
    }

    public function open(#[\SensitiveParameter] string $key): ?Session
    {
        if (!$this->accepts($key)) {
            return null;
        }
        $expiresAt = $this->clock->now()->getTimestamp() + self::SESSION_SECONDS;

        return new Session($expiresAt.'.'.$this->sign($expiresAt), $expiresAt);
    }

    public function acceptsSession(#[\SensitiveParameter] string $cookie): bool
    {
        if (!$this->enabled() || !preg_match('/^(\d{1,12})\.([0-9a-f]{64})$/D', $cookie, $parts)) {
            return false;
        }

        return hash_equals($this->sign((int) $parts[1]), $parts[2]) && (int) $parts[1] > $this->clock->now()->getTimestamp();
    }

    private function sign(int $expiresAt): string
    {
        return hash_hmac('sha256', 'documents-session:'.$expiresAt, $this->key);
    }
}
