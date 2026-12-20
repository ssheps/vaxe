<?php

declare(strict_types=1);

namespace Vaxe\Documents\Repository;

use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Exception\DriverException;
use Doctrine\ORM\EntityManagerInterface;
use Vaxe\Documents\Exception\TransferError;
use Vaxe\Documents\Service\DocumentArchive;
use Vaxe\Documents\Service\DocumentDump;

final readonly class PostgresDocumentArchive implements DocumentArchive
{
    private const string DOCUMENTS = 'id, parent_id, slug, title, body, type, status, position, version, created_at, updated_at, archived_at';
    private const string TAGS = 'document_id, tag_code';
    private const string REVISIONS = 'document_id, version, parent_id, slug, title, body, type, status, tags, archived, created_at';

    public function __construct(private EntityManagerInterface $em)
    {
    }

    public function read(): DocumentDump
    {
        return $this->em->getConnection()->transactional(function (Connection $db): DocumentDump {
            WriteLock::acquire($db);

            return new DocumentDump(
                $this->rows($db, 'documents', self::DOCUMENTS, 'id'),
                $this->rows($db, 'document_tags', self::TAGS, 'document_id, tag_code COLLATE "C"'),
                $this->rows($db, 'document_revisions', self::REVISIONS, 'document_id, version'),
            );
        });
    }

    public function fill(DocumentDump $dump): void
    {
        try {
            $this->em->getConnection()->transactional(function (Connection $db) use ($dump): void {
                WriteLock::acquire($db);
                if ($db->fetchOne('SELECT EXISTS (SELECT FROM documents)')) {
                    throw new TransferError('The knowledge base is not empty. Import works only into an empty one.');
                }
                $this->insert($db, 'documents', self::DOCUMENTS, $dump->documents);
                $db->executeStatement(
                    'INSERT INTO tags (code) SELECT DISTINCT tag_code FROM jsonb_populate_recordset(NULL::document_tags, ?::jsonb) ON CONFLICT DO NOTHING',
                    [$this->json($dump->tags)],
                );
                $this->insert($db, 'document_tags', self::TAGS, $dump->tags);
                $this->insert($db, 'document_revisions', self::REVISIONS, $dump->revisions);
                $this->verify($db);
            });
        } catch (DriverException $error) {
            throw new TransferError('The database refused the file: '.$error->getPrevious()?->getMessage(), previous: $error);
        }
    }

    /** Rules that table constraints cannot express. */
    private function verify(Connection $db): void
    {
        if ($db->fetchOne(<<<'SQL'
            WITH RECURSIVE tree AS (
                SELECT id FROM documents WHERE parent_id IS NULL
                UNION ALL
                SELECT d.id FROM documents d JOIN tree ON d.parent_id = tree.id
            )
            SELECT EXISTS (SELECT FROM documents WHERE id NOT IN (SELECT id FROM tree))
            SQL)) {
            throw new TransferError('The file has a cycle in the document tree.');
        }
        if ($db->fetchOne('SELECT EXISTS (SELECT FROM documents d JOIN documents p ON p.id = d.parent_id WHERE d.archived_at IS NULL AND p.archived_at IS NOT NULL)')) {
            throw new TransferError('The file has an active document inside an archived one.');
        }
        if ($db->fetchOne('SELECT EXISTS (SELECT FROM documents d WHERE NOT EXISTS (SELECT FROM document_revisions r WHERE r.document_id = d.id AND r.version = d.version))')) {
            throw new TransferError('The file has a document without its current revision.');
        }
    }

    /** @return list<array<string, mixed>> */
    private function rows(Connection $db, string $table, string $columns, string $order): array
    {
        $rows = [];
        foreach ($db->iterateColumn("SELECT to_jsonb(t) FROM (SELECT $columns FROM $table ORDER BY $order) t") as $json) {
            /** @var array<string, mixed> $row */
            $row = json_decode(is_string($json) ? $json : '', true, 16, JSON_THROW_ON_ERROR);
            $rows[] = $row;
        }

        return $rows;
    }

    /** @param list<array<string, mixed>> $rows */
    private function insert(Connection $db, string $table, string $columns, array $rows): void
    {
        $db->executeStatement(
            "INSERT INTO $table ($columns) SELECT $columns FROM jsonb_populate_recordset(NULL::$table, ?::jsonb)",
            [$this->json($rows)],
        );
    }

    /** @param list<array<string, mixed>> $rows */
    private function json(array $rows): string
    {
        return json_encode($rows, JSON_THROW_ON_ERROR);
    }
}
