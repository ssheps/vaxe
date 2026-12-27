<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Exception\RequestDenied;
use Psr\Clock\ClockInterface;

/**
 * A newcomer leads one event at a time until one of them succeeds: somebody has confirmed "we met".
 * An event that nobody joined, or that was cancelled in advance, does not count: otherwise they would be stuck forever.
 */
final readonly class Newcomers
{
    public function __construct(private EventStore $events, private ClockInterface $clock)
    {
    }

    public function isExperienced(string $accountId): bool
    {
        return $this->events->confirmedMeetings($accountId) > 0;
    }

    public function busyWith(string $accountId): ?string
    {
        return $this->isExperienced($accountId) ? null : $this->events->unfinished($accountId, $this->clock->now());
    }

    /** @throws RequestDenied */
    public function checkNext(string $accountId): void
    {
        if ($this->busyWith($accountId) !== null) {
            throw new RequestDenied('first_event_unfinished', 409);
        }
    }
}
