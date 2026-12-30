<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\ExpiredStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;

final readonly class PostgresExpired implements ExpiredStore
{
    public function __construct(private Connection $db)
    {
    }

    public function remove(\DateTimeImmutable $now, \DateTimeImmutable $codesBefore): array
    {
        $delete = fn (string $sql, \DateTimeImmutable $before): int => (int) $this->db->executeStatement($sql, [$before], [Types::DATETIMETZ_IMMUTABLE]);

        return [
            'codes' => $delete('DELETE FROM sign_in_codes WHERE created_at<?', $codesBefore),
            'letters with codes' => $delete("DELETE FROM letters WHERE kind='code' AND created_at<?", $codesBefore),
            'sessions' => $delete('DELETE FROM account_sessions WHERE expires_at<?', $now),
            'demo grants' => $delete('DELETE FROM demo_grants WHERE expires_at<?', $now),
        ];
    }
}
