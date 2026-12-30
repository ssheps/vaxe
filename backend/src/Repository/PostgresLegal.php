<?php

declare(strict_types=1);

namespace App\Repository;

use App\Dto\Legal\LegalText;
use App\Service\Legal\LegalStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;

final readonly class PostgresLegal implements LegalStore
{
    public function __construct(private Connection $db)
    {
    }

    public function current(\DateTimeImmutable $now, bool $withDrafts): array
    {
        return array_map(intval(...), $this->db->fetchAllKeyValue(
            'SELECT code, max(version) FROM legal_documents WHERE effective_at<=? AND (approved OR ?) GROUP BY code',
            [$now, $withDrafts],
            [Types::DATETIMETZ_IMMUTABLE, Types::BOOLEAN],
        ));
    }

    public function find(string $code, int $version, string $locale): ?LegalText
    {
        $row = $this->db->fetchAssociative(<<<'SQL'
            SELECT title, body, approved, to_char(effective_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS effective
            FROM legal_documents WHERE code=? AND version=? AND locale=?
            SQL, [$code, $version, $locale]);

        return $row === false ? null
            : new LegalText($code, $version, $locale, $row['title'], $row['body'], $row['effective'], !$row['approved']);
    }

    public function add(LegalText $text): bool
    {
        return (bool) $this->db->executeStatement(
            'INSERT INTO legal_documents(code,version,locale,title,body,approved,effective_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT DO NOTHING',
            [$text->code, $text->version, $text->locale, $text->title, $text->body, !$text->draft, $text->effectiveAt],
            [5 => Types::BOOLEAN],
        );
    }
}
