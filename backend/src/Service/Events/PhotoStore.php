<?php

declare(strict_types=1);

namespace App\Service\Events;

/** @phpstan-type Photo array{id: string, accountId: string, approved: bool} */
interface PhotoStore
{
    public function add(string $id, string $accountId, bool $approved, string $bytes, \DateTimeImmutable $now): void;

    /** @return Photo|null */
    public function find(string $id): ?array;

    public function read(string $id): ?string;

    public function addedSince(string $accountId, \DateTimeImmutable $since): int;

    /**
     * How the photo is used by an event the viewer may know about.
     *
     * @return array{cover: bool, hint: bool} hint is true only for people who go
     */
    public function uses(string $id, ?string $viewerId): array;

    /** Photos by which people recognised each other are not needed after the meeting, and neither are unused ones. */
    public function removeStale(\DateTimeImmutable $endedBefore, \DateTimeImmutable $unusedSince): int;
}
