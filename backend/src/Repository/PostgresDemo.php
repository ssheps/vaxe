<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Demo\DemoStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Symfony\Component\Uid\Uuid;

/** @phpstan-import-type Identity from DemoStore */
final readonly class PostgresDemo implements DemoStore
{
    public function __construct(private Connection $db)
    {
    }

    public function identities(string $deviceHash, string $provider): array
    {
        return array_map($this->identity(...), $this->db->fetchAllAssociative(
            'SELECT id,name,email FROM demo_identities WHERE device_hash=? AND provider=? ORDER BY created_at, id LIMIT 20',
            [$deviceHash, $provider],
        ));
    }

    public function addIdentity(string $deviceHash, string $provider, string $name, string $email, \DateTimeImmutable $now): array
    {
        $id = Uuid::v7()->toRfc4122();
        $this->db->executeStatement(
            'INSERT INTO demo_identities(id,device_hash,provider,name,email,created_at) VALUES(?,?,?,?,?,?)',
            [$id, $deviceHash, $provider, $name, $email, $now],
            [5 => Types::DATETIMETZ_IMMUTABLE],
        );

        return ['id' => $id, 'name' => $name, 'email' => $email];
    }

    public function grant(string $codeHash, string $identityId, string $email, \DateTimeImmutable $expiresAt): void
    {
        $this->db->executeStatement(
            'INSERT INTO demo_grants(code_hash,identity_id,email,expires_at) VALUES(?,?,?,?)',
            [$codeHash, $identityId, $email, $expiresAt],
            [3 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function redeem(string $codeHash, string $provider, \DateTimeImmutable $now): ?array
    {
        $row = $this->db->fetchAssociative(<<<'SQL'
            DELETE FROM demo_grants g USING demo_identities i
            WHERE g.code_hash=? AND i.id=g.identity_id AND i.provider=? AND g.expires_at>?
            RETURNING i.id, i.name, g.email
            SQL, [$codeHash, $provider, $now], [2 => Types::DATETIMETZ_IMMUTABLE]);

        return $row === false ? null : $this->identity($row);
    }

    public function claimMailbox(string $deviceHash, string $email): void
    {
        $this->db->executeStatement('INSERT INTO demo_mailboxes(device_hash,email) VALUES(?,?) ON CONFLICT DO NOTHING', [$deviceHash, $email]);
    }

    public function letters(string $deviceHash): array
    {
        $rows = $this->db->fetchAllAssociative(<<<'SQL'
            SELECT l.id, l.email, l.kind, l.subject, l.body, l.event_id,
                to_char(l.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS at
            FROM letters l JOIN demo_mailboxes m ON m.email=l.email AND m.device_hash=?
            ORDER BY l.created_at DESC, l.id DESC LIMIT 30
            SQL, [$deviceHash]);

        return array_map(static fn (array $row): array => [
            'id' => $row['id'], 'email' => $row['email'], 'kind' => $row['kind'], 'subject' => $row['subject'],
            'body' => $row['body'], 'eventId' => $row['event_id'], 'at' => $row['at'],
        ], $rows);
    }

    public function rewind(string $eventId, string $authorId, \DateTimeImmutable $startsAt): bool
    {
        return (bool) $this->db->executeStatement(<<<'SQL'
            UPDATE events SET starts_at=:start,
                local_date=(CAST(:start AS timestamptz) AT TIME ZONE time_zone)::date,
                local_time=(CAST(:start AS timestamptz) AT TIME ZONE time_zone)::time
            WHERE id=:id AND author_id=:author AND status='published'
            SQL, ['start' => $startsAt->format('Y-m-d H:i:00P'), 'id' => $eventId, 'author' => $authorId]);
    }

    /**
     * @param array<string, mixed> $row
     *
     * @return Identity
     */
    private function identity(array $row): array
    {
        return ['id' => $row['id'], 'name' => $row['name'], 'email' => $row['email']];
    }
}
