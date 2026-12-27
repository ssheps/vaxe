<?php

declare(strict_types=1);

namespace App\Service\Demo;

use App\Dto\Account;
use App\Dto\Done;
use App\Exception\RequestDenied;
use App\Service\Events\AfterMeetings;
use Psr\Clock\ClockInterface;

/** Nobody wants to wait for a day to see what happens after a meeting. */
final readonly class RewindEvent
{
    public function __construct(private DemoStore $store, private AfterMeetings $after, private ClockInterface $clock)
    {
    }

    public function __invoke(Account $author, string $eventId): Done
    {
        if (!$this->store->rewind($eventId, $author->id, $this->clock->now()->modify('-1 day'))) {
            throw new RequestDenied('event_not_found', 404);
        }
        $this->after->ask($eventId, $author->id);

        return new Done();
    }
}
