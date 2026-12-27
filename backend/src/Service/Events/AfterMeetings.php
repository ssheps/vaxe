<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Service\Letters;
use App\Service\UnitOfWork;
use Psr\Clock\ClockInterface;

/** Runs on a schedule: asks how a meeting went and removes what is not needed any more. */
final readonly class AfterMeetings
{
    public function __construct(
        private EventStore $events,
        private ParticipantStore $participants,
        private PhotoStore $photos,
        private Letters $letters,
        private UnitOfWork $work,
        private ClockInterface $clock,
    ) {
    }

    /** @return array{asked: int, photos: int} */
    public function __invoke(): array
    {
        $now = $this->clock->now();
        $ended = $now->modify('-'.EventRules::MEETING_MINUTES.' minutes');
        $asked = 0;
        foreach ($this->events->unasked($ended) as $event) {
            $asked += $this->ask($event['id'], $event['authorId']);
        }

        return ['asked' => $asked, 'photos' => $this->photos->removeStale($now->modify('-1 day'), $now->modify('-1 day'))];
    }

    public function ask(string $eventId, string $authorId): int
    {
        return $this->work->run(function () use ($eventId, $authorId): int {
            $this->events->lock($eventId);
            $event = $this->events->find($eventId, $authorId, 'ru');
            if ($event === null) {
                return 0;
            }
            $people = $this->participants->people($eventId, 'going');
            foreach ($people as $person) {
                $this->letters->write($person['email'], 'met', $person['locale'], [
                    '{title}' => $event['title'], '{author}' => (string) $event['authorName'],
                ], $eventId);
            }
            $this->events->markAsked($eventId, $this->clock->now());

            return count($people);
        });
    }
}
