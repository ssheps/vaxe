<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Events\TalkStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Symfony\Component\Uid\Uuid;

final readonly class PostgresTalk implements TalkStore
{
    public function __construct(private Connection $db)
    {
    }

    public function comments(string $eventId): array
    {
        $rows = $this->db->fetchAllAssociative(<<<'SQL'
            SELECT c.id, c.account_id, a.name, c.body,
                to_char(c.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS at
            FROM event_comments c JOIN accounts a ON a.id=c.account_id
            WHERE c.event_id=? ORDER BY c.created_at DESC, c.id DESC LIMIT 200
            SQL, [$eventId]);

        return array_map(static fn (array $row): array => [
            'id' => $row['id'], 'authorId' => $row['account_id'], 'name' => $row['name'], 'text' => $row['body'], 'at' => $row['at'],
        ], array_reverse($rows));
    }

    public function commentsSince(string $accountId, \DateTimeImmutable $since): int
    {
        return (int) $this->db->fetchOne(
            'SELECT count(*) FROM event_comments WHERE account_id=? AND created_at>?',
            [$accountId, $since],
            [1 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function comment(string $eventId, string $accountId, string $text, \DateTimeImmutable $now): void
    {
        $this->db->executeStatement(
            'INSERT INTO event_comments(id,event_id,account_id,body,created_at) VALUES(?,?,?,?,?)',
            [Uuid::v7()->toRfc4122(), $eventId, $accountId, $text, $now],
            [4 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function like(string $eventId, string $accountId, bool $on): void
    {
        $this->db->executeStatement(
            $on ? 'INSERT INTO event_likes(event_id,account_id) VALUES(?,?) ON CONFLICT DO NOTHING'
                : 'DELETE FROM event_likes WHERE event_id=? AND account_id=?',
            [$eventId, $accountId],
        );
    }

    public function report(string $eventId, string $accountId, string $reason): void
    {
        $this->db->executeStatement(
            'INSERT INTO event_reports(event_id,account_id,reason) VALUES(?,?,?) ON CONFLICT DO NOTHING',
            [$eventId, $accountId, $reason],
        );
    }
}
