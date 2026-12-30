<?php

declare(strict_types=1);

namespace App\Service\Auth;

use App\Dto\Account;

interface AccountStore
{
    public function find(string $id): ?Account;

    public function byEmail(string $email): ?Account;

    public function byIdentity(string $provider, string $subject): ?Account;

    /**
     * Returns the existing account when somebody else has just taken the address.
     * A new one disappears at the given time unless it is kept.
     */
    public function add(string $email, ?string $name, string $locale, \DateTimeImmutable $expiresAt): Account;

    public function keep(string $accountId): void;

    public function link(string $accountId, string $provider, string $subject): void;

    public function rename(string $accountId, string $name): void;

    /** Actions of one person go one after another until the transaction ends. */
    public function lock(string $accountId): void;

    public function openSession(string $tokenHash, string $accountId, \DateTimeImmutable $expiresAt): void;

    public function bySession(string $tokenHash, \DateTimeImmutable $now): ?Account;

    public function closeSession(string $tokenHash): void;
}
