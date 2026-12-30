<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Legal\ConsentStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Symfony\Component\Uid\Uuid;

final readonly class PostgresConsents implements ConsentStore
{
    public function __construct(private Connection $db)
    {
    }

    public function active(string $accountId): array
    {
        $rows = $this->db->fetchAllAssociative(
            'SELECT code, version FROM account_consents WHERE account_id=? AND revoked_at IS NULL ORDER BY code, version',
            [$accountId],
        );

        return array_map(static fn (array $row): array => ['code' => $row['code'], 'version' => (int) $row['version']], $rows);
    }

    public function add(string $accountId, string $code, int $version, string $locale, \DateTimeImmutable $now): void
    {
        $this->db->executeStatement(<<<'SQL'
            INSERT INTO account_consents(id,account_id,code,version,locale,accepted_at) VALUES(?,?,?,?,?,?)
            ON CONFLICT (account_id,code,version) WHERE revoked_at IS NULL DO NOTHING
            SQL, [Uuid::v7()->toRfc4122(), $accountId, $code, $version, $locale, $now], [5 => Types::DATETIMETZ_IMMUTABLE]);
    }
}
