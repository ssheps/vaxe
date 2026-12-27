<?php

declare(strict_types=1);

namespace App\Service\Events;

interface TalkStore
{
    /** @return list<array{id: string, authorId: string, name: string|null, text: string, at: string}> the latest ones, from old to new */
    public function comments(string $eventId): array;

    public function commentsSince(string $accountId, \DateTimeImmutable $since): int;

    public function comment(string $eventId, string $accountId, string $text, \DateTimeImmutable $now): void;

    public function like(string $eventId, string $accountId, bool $on): void;

    public function report(string $eventId, string $accountId, string $reason): void;
}
