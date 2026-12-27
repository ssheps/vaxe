<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\AdminSession;
use Psr\Clock\ClockInterface;

/**
 * The same sign-in as in vaxe-doc, but the app's own: that package is going to move out.
 * An empty key closes the admin area. Sessions are signed with the key, so replacing it revokes them.
 */
final readonly class AdminAccess
{
    private const int SESSION_SECONDS = 43200;

    public function __construct(#[\SensitiveParameter] private string $key, private ClockInterface $clock)
    {
    }

    public function enabled(): bool
    {
        return $this->key !== '';
    }

    public function open(#[\SensitiveParameter] string $key): ?AdminSession
    {
        if (!$this->enabled() || !hash_equals($this->key, $key)) {
            return null;
        }
        $expiresAt = $this->clock->now()->getTimestamp() + self::SESSION_SECONDS;

        return new AdminSession($expiresAt.'.'.$this->sign($expiresAt), $expiresAt);
    }

    public function accepts(#[\SensitiveParameter] string $cookie): bool
    {
        if (!$this->enabled() || !preg_match('/^(\d{1,12})\.([0-9a-f]{64})$/D', $cookie, $parts)) {
            return false;
        }

        return hash_equals($this->sign((int) $parts[1]), $parts[2]) && (int) $parts[1] > $this->clock->now()->getTimestamp();
    }

    private function sign(int $expiresAt): string
    {
        return hash_hmac('sha256', 'admin-session:'.$expiresAt, $this->key);
    }
}
