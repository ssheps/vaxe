<?php

declare(strict_types=1);

namespace App\Service\Events;

/** @phpstan-import-type Person from EventStore */
interface ParticipantStore
{
    /** @return 'going'|'asked'|'declined'|'left'|null */
    public function status(string $eventId, string $accountId): ?string;

    public function put(string $eventId, string $accountId, string $status, \DateTimeImmutable $now): void;

    /** Whether anybody else has ever been accepted. */
    public function hadOthers(string $eventId, string $accountId): bool;

    /** @return list<Person> */
    public function people(string $eventId, string $status): array;

    public function setMet(string $eventId, string $accountId, bool $met): void;
}
