<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Dto\Account;
use App\Dto\Events\EventPost;
use App\Exception\RequestDenied;
use App\Service\Letters;
use App\Service\UnitOfWork;
use Psr\Clock\ClockInterface;

/** @phpstan-import-type EventRow from EventStore */
final readonly class Participation
{
    public function __construct(
        private EventStore $events,
        private ParticipantStore $participants,
        private ShowEvents $show,
        private Letters $letters,
        private UnitOfWork $work,
        private ClockInterface $clock,
    ) {
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function join(Account $person, string $id, string $locale): EventPost
    {
        if ($person->name === null) {
            throw new RequestDenied('name_required', 409);
        }

        return $this->change($person, $id, $locale, function (array $event) use ($person): void {
            if ($event['authorId'] === $person->id) {
                throw new RequestDenied('own_event', 409);
            }
            $this->mustBeAhead($event);
            $status = $this->participants->status($event['id'], $person->id);
            if ($status === 'going' || $status === 'asked') {
                return;
            }
            if ($status === 'declined') {
                throw new RequestDenied('declined', 403);
            }
            if ($event['approve']) {
                $this->participants->put($event['id'], $person->id, 'asked', $this->clock->now());
                $this->tellAuthor($event, 'request', (string) $person->name);

                return;
            }
            $this->accept($event, $person->id);
        });
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function leave(Account $person, string $id, string $locale): EventPost
    {
        return $this->change($person, $id, $locale, function (array $event) use ($person): void {
            $status = $this->participants->status($event['id'], $person->id);
            if ($status !== 'going' && $status !== 'asked') {
                return;
            }
            $this->mustBeAhead($event);
            $this->participants->put($event['id'], $person->id, 'left', $this->clock->now());
        });
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function answer(Account $author, string $id, string $personId, bool $yes, string $locale): EventPost
    {
        return $this->change($author, $id, $locale, function (array $event) use ($author, $personId, $yes): void {
            $this->mustBeMine($event, $author);
            $this->mustBeAhead($event);
            $people = array_column($this->participants->people($event['id'], 'asked'), null, 'id');
            $person = $people[$personId] ?? throw new RequestDenied('request_not_found', 404);
            if ($yes) {
                $this->accept($event, $personId);
            } else {
                $this->participants->put($event['id'], $personId, 'declined', $this->clock->now());
            }
            $this->letters->write($person['email'], $yes ? 'accepted' : 'declined', $person['locale'], $this->values($event), $event['id']);
        });
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function met(Account $person, string $id, bool $met, string $locale): EventPost
    {
        return $this->change($person, $id, $locale, function (array $event) use ($person, $met): void {
            if ($event['joined'] !== 'going' || $event['status'] !== 'published') {
                throw new RequestDenied('not_participant', 403);
            }
            if ($this->show->phase($event) !== 'past') {
                throw new RequestDenied('meeting_ahead', 409);
            }
            $this->participants->setMet($event['id'], $person->id, $met);
        });
    }

    /** @param 'ru'|'en'|'vi' $locale */
    public function cancel(Account $author, string $id, string $locale): EventPost
    {
        return $this->change($author, $id, $locale, function (array $event) use ($author): void {
            $this->mustBeMine($event, $author);
            if ($event['status'] === 'cancelled') {
                return;
            }
            $this->mustBeAhead($event);
            $this->events->cancel($event['id']);
            foreach ([...$this->participants->people($event['id'], 'going'), ...$this->participants->people($event['id'], 'asked')] as $person) {
                $this->letters->write($person['email'], 'cancelled', $person['locale'], $this->values($event), $event['id']);
            }
        });
    }

    /** @param EventRow $event */
    private function accept(array $event, string $personId): void
    {
        // Only the first company is news worth a letter of its own.
        $first = !$this->participants->hadOthers($event['id'], $personId)
            && $this->participants->status($event['id'], $personId) !== 'left';
        $this->participants->put($event['id'], $personId, 'going', $this->clock->now());
        if ($first) {
            $this->tellAuthor($event, $event['howKind'] === null ? 'first' : 'first_known');
        }
    }

    /** @param EventRow $event */
    private function tellAuthor(array $event, string $kind, string $name = ''): void
    {
        $this->letters->write($event['authorEmail'], $kind, $event['authorLocale'], $this->values($event) + ['{name}' => $name], $event['id']);
    }

    /**
     * @param EventRow $event
     *
     * @return array<string, string>
     */
    private function values(array $event): array
    {
        return ['{title}' => $event['title'], '{date}' => $event['date'], '{time}' => $event['time']];
    }

    /** @param EventRow $event */
    private function mustBeMine(array $event, Account $author): void
    {
        if ($event['authorId'] !== $author->id) {
            throw new RequestDenied('not_author', 403);
        }
    }

    /** @param EventRow $event */
    private function mustBeAhead(array $event): void
    {
        if ($event['status'] !== 'published') {
            throw new RequestDenied('event_cancelled', 409);
        }
        if ($this->show->phase($event) !== 'upcoming') {
            throw new RequestDenied('event_started', 409);
        }
    }

    /**
     * @param 'ru'|'en'|'vi' $locale
     * @param \Closure(EventRow): void $action
     */
    private function change(Account $person, string $id, string $locale, \Closure $action): EventPost
    {
        $this->work->run(function () use ($person, $id, $locale, $action): void {
            $this->events->lock($id);
            $action($this->show->visible($id, $locale, $person->id));
        });

        return $this->show->one($id, $locale, $person->id);
    }
}
