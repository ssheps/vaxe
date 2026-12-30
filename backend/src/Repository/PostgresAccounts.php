<?php

declare(strict_types=1);

namespace App\Repository;

use App\Dto\Account;
use App\Service\Auth\AccountStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Symfony\Component\Uid\Uuid;

final readonly class PostgresAccounts implements AccountStore
{
    private const string FIELDS = 'SELECT a.id, a.name, a.email, a.locale FROM accounts a ';

    public function __construct(private Connection $db)
    {
    }

    public function find(string $id): ?Account
    {
        return $this->one('WHERE a.id=?', [$id]);
    }

    public function byEmail(string $email): ?Account
    {
        return $this->one('WHERE a.email=?', [$email]);
    }

    public function byIdentity(string $provider, string $subject): ?Account
    {
        return $this->one('JOIN account_identities i ON i.account_id=a.id WHERE i.provider=? AND i.subject=?', [$provider, $subject]);
    }

    public function add(string $email, ?string $name, string $locale, \DateTimeImmutable $expiresAt): Account
    {
        $this->db->executeStatement(
            'INSERT INTO accounts(id,email,name,locale,expires_at) VALUES(?,?,?,?,?) ON CONFLICT (email) DO NOTHING',
            [Uuid::v7()->toRfc4122(), $email, $name, $locale, $expiresAt],
            [4 => Types::DATETIMETZ_IMMUTABLE],
        );

        return $this->byEmail($email) ?? throw new \LogicException('The account has just been saved.');
    }

    public function link(string $accountId, string $provider, string $subject): void
    {
        $this->db->executeStatement(
            'INSERT INTO account_identities(provider,subject,account_id) VALUES(?,?,?) ON CONFLICT DO NOTHING',
            [$provider, $subject, $accountId],
        );
    }

    public function rename(string $accountId, string $name): void
    {
        $this->db->executeStatement('UPDATE accounts SET name=? WHERE id=?', [$name, $accountId]);
    }

    public function lock(string $accountId): void
    {
        $this->db->executeStatement('SELECT 1 FROM accounts WHERE id=? FOR UPDATE', [$accountId]);
    }

    public function keep(string $accountId): void
    {
        $this->db->executeStatement('UPDATE accounts SET expires_at=NULL WHERE id=?', [$accountId]);
    }

    public function openSession(string $tokenHash, string $accountId, \DateTimeImmutable $expiresAt): void
    {
        $this->db->executeStatement(
            'INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES(?,?,?)',
            [$tokenHash, $accountId, $expiresAt],
            [2 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function bySession(string $tokenHash, \DateTimeImmutable $now): ?Account
    {
        return $this->one(
            'JOIN account_sessions s ON s.account_id=a.id WHERE s.token_hash=? AND s.expires_at>?',
            [$tokenHash, $now],
            [1 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function closeSession(string $tokenHash): void
    {
        $this->db->executeStatement('DELETE FROM account_sessions WHERE token_hash=?', [$tokenHash]);
    }

    /**
     * @param list<mixed> $values
     * @param array<int<0, max>, string> $types
     */
    private function one(string $where, array $values, array $types = []): ?Account
    {
        $row = $this->db->fetchAssociative(self::FIELDS.$where, $values, $types);

        return $row === false ? null : new Account($row['id'], $row['name'], $row['email'], $row['locale']);
    }
}
