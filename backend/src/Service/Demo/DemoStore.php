<?php

declare(strict_types=1);

namespace App\Service\Demo;

/**
 * @phpstan-type Identity array{id: string, name: string, email: string}
 * @phpstan-type Letter array{id: string, email: string, kind: string, subject: string, body: string, eventId: string|null, at: string}
 */
interface DemoStore
{
    /** @return list<Identity> */
    public function identities(string $deviceHash, string $provider): array;

    /** @return Identity */
    public function addIdentity(string $deviceHash, string $provider, string $name, string $email, \DateTimeImmutable $now): array;

    public function grant(string $codeHash, string $identityId, string $email, \DateTimeImmutable $expiresAt): void;

    /** @return Identity|null the grant disappears with the first look */
    public function redeem(string $codeHash, string $provider, \DateTimeImmutable $now): ?array;

    public function claimMailbox(string $deviceHash, string $email): void;

    /** @return list<Letter> */
    public function letters(string $deviceHash): array;

    /** Moves the start of an event into the past. */
    public function rewind(string $eventId, string $authorId, \DateTimeImmutable $startsAt): bool;
}
