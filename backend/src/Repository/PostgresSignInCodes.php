<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Auth\SignInCodes;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;

final readonly class PostgresSignInCodes implements SignInCodes
{
    public function __construct(private Connection $db)
    {
    }

    public function sentSince(string $email, \DateTimeImmutable $since): int
    {
        return (int) $this->db->fetchOne(
            'SELECT count(*) FROM sign_in_codes WHERE email=? AND created_at>?',
            [$email, $since],
            [1 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function add(string $email, string $hash, \DateTimeImmutable $now, \DateTimeImmutable $expiresAt): void
    {
        $this->db->executeStatement(
            'INSERT INTO sign_in_codes(email,code_hash,created_at,expires_at) VALUES(?,?,?,?)',
            [$email, $hash, $now, $expiresAt],
            [2 => Types::DATETIMETZ_IMMUTABLE, 3 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function attempt(string $email, int $limit, \DateTimeImmutable $now): ?string
    {
        $hash = $this->db->fetchOne(<<<'SQL'
            UPDATE sign_in_codes SET attempts=attempts+1
            WHERE id=(SELECT max(id) FROM sign_in_codes WHERE email=:email)
                AND attempts<:limit AND expires_at>:now
            RETURNING code_hash
            SQL, ['email' => $email, 'limit' => $limit, 'now' => $now], ['now' => Types::DATETIMETZ_IMMUTABLE]);

        return $hash === false ? null : (string) $hash;
    }

    public function forget(string $email): void
    {
        $this->db->executeStatement('UPDATE sign_in_codes SET expires_at=created_at WHERE email=?', [$email]);
    }
}
