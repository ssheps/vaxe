<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Events\ParticipantStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;

final readonly class PostgresParticipants implements ParticipantStore
{
    public function __construct(private Connection $db)
    {
    }

    public function status(string $eventId, string $accountId): ?string
    {
        /** @var 'going'|'asked'|'declined'|'left'|false $status The table has a check. */
        $status = $this->db->fetchOne('SELECT status FROM event_participants WHERE event_id=? AND account_id=?', [$eventId, $accountId]);

        return $status === false ? null : $status;
    }

    public function put(string $eventId, string $accountId, string $status, \DateTimeImmutable $now): void
    {
        $this->db->executeStatement(<<<'SQL'
            INSERT INTO event_participants(event_id,account_id,status,joined_at) VALUES(?,?,?,?)
            ON CONFLICT (event_id,account_id) DO UPDATE SET status=excluded.status
            SQL, [$eventId, $accountId, $status, $now], [3 => Types::DATETIMETZ_IMMUTABLE]);
    }

    public function hadOthers(string $eventId, string $accountId): bool
    {
        return $this->db->fetchOne(
            "SELECT 1 FROM event_participants WHERE event_id=? AND account_id<>? AND status IN ('going','left')",
            [$eventId, $accountId],
        ) !== false;
    }

    public function people(string $eventId, string $status): array
    {
        $rows = $this->db->fetchAllAssociative(<<<'SQL'
            SELECT a.id, a.name, a.email, a.locale FROM event_participants p JOIN accounts a ON a.id=p.account_id
            WHERE p.event_id=? AND p.status=? ORDER BY p.joined_at, a.id LIMIT 200
            SQL, [$eventId, $status]);

        return array_map(static fn (array $row): array => [
            'id' => $row['id'], 'name' => $row['name'], 'email' => $row['email'], 'locale' => $row['locale'],
        ], $rows);
    }

    public function setMet(string $eventId, string $accountId, bool $met): void
    {
        $this->db->executeStatement(
            "UPDATE event_participants SET met=? WHERE event_id=? AND account_id=? AND status='going'",
            [$met, $eventId, $accountId],
            [Types::BOOLEAN],
        );
    }
}
