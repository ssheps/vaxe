<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\LetterStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Symfony\Component\Uid\Uuid;

final readonly class PostgresLetters implements LetterStore
{
    public function __construct(private Connection $db)
    {
    }

    public function add(string $email, string $kind, string $subject, string $body, ?string $eventId, \DateTimeImmutable $now): void
    {
        $this->db->executeStatement(
            'INSERT INTO letters(id,email,kind,subject,body,event_id,created_at) VALUES(?,?,?,?,?,?,?)',
            [Uuid::v7()->toRfc4122(), $email, $kind, $subject, $body, $eventId, $now],
            [6 => Types::DATETIMETZ_IMMUTABLE],
        );
    }
}
