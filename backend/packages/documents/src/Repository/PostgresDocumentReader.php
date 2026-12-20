<?php

declare(strict_types=1);

namespace Vaxe\Documents\Repository;

use Doctrine\ORM\EntityManagerInterface;
use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\DocumentList;
use Vaxe\Documents\Dto\DocumentQuery;
use Vaxe\Documents\Dto\DocumentSummary;
use Vaxe\Documents\Dto\RevisionDetails;
use Vaxe\Documents\Dto\RevisionList;
use Vaxe\Documents\Dto\RevisionSummary;
use Vaxe\Documents\Dto\SearchHit;
use Vaxe\Documents\Dto\TagList;
use Vaxe\Documents\Dto\TagUsage;
use Vaxe\Documents\Dto\Timestamp;
use Vaxe\Documents\Entity\Document;
use Vaxe\Documents\Entity\DocumentRevision;
use Vaxe\Documents\Entity\DocumentStatus;
use Vaxe\Documents\Service\DocumentReader;

final readonly class PostgresDocumentReader implements DocumentReader
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    public function list(DocumentQuery $query): DocumentList
    {
        $where = [$query->archived ? 'd.archived_at IS NOT NULL' : 'd.archived_at IS NULL'];
        $params = [];
        if (trim($query->q) !== '') {
            $where[] = '(d.title ILIKE :q OR d.slug ILIKE :q OR d.body ILIKE :q)';
            $params['q'] = '%'.addcslashes(trim($query->q), '\\%_').'%';
        }
        if ($query->tag !== null) {
            $where[] = 'EXISTS (SELECT FROM document_tags t WHERE t.document_id = d.id AND t.tag_code = :tag)';
            $params['tag'] = $query->tag;
        }
        if ($query->type !== null) {
            $where[] = 'd.type = :type';
            $params['type'] = $query->type;
        }
        if ($query->status) {
            $where[] = 'd.status = :status';
            $params['status'] = $query->status->value;
        }
        $filter = implode(' AND ', $where);
        $db = $this->em->getConnection();
        /** @var list<array{id: string, parent_id: ?string, slug: string, title: string, type: string, status: string, position: int, version: int, updated_at: string, archived_at: ?string, tags: string}> $rows */
        $rows = $db->fetchAllAssociative(<<<SQL
            SELECT d.id, d.parent_id, d.slug, d.title, d.type, d.status, d.position, d.version, d.updated_at, d.archived_at,
                (SELECT coalesce(json_agg(t.tag_code ORDER BY t.tag_code COLLATE "C"), '[]') FROM document_tags t WHERE t.document_id = d.id) AS tags
            FROM documents d
            WHERE $filter
            ORDER BY d.position, d.id
            LIMIT :limit OFFSET :offset
            SQL, [...$params, 'limit' => $query->limit, 'offset' => $query->offset]);

        return new DocumentList(
            array_map($this->summary(...), $rows),
            $this->number($db->fetchOne("SELECT count(*) FROM documents d WHERE $filter", $params)),
        );
    }

    public function get(string $id): ?DocumentDetails
    {
        $document = $this->em->find(Document::class, $id);

        return $document ? DocumentDetails::of($document) : null;
    }

    public function getBySlug(string $slug): ?DocumentDetails
    {
        $document = $this->em->getRepository(Document::class)->findOneBy(['slug' => $slug]);

        return $document ? DocumentDetails::of($document) : null;
    }

    public function search(string $query, int $limit): array
    {
        /** @var list<array{slug: string, title: string, status: string, excerpt: string}> $rows */
        $rows = $this->em->getConnection()->fetchAllAssociative(<<<'SQL'
            WITH query AS (
                SELECT lexemes, array_to_string(ARRAY(SELECT quote_literal(word) FROM unnest(lexemes) AS word), ' | ')::tsquery AS any_word
                FROM (SELECT tsvector_to_array(to_tsvector('russian', :query)) AS lexemes) AS parsed
            ), matched AS (
                SELECT d.id, d.slug, d.title, d.status, d.body, query.any_word, cardinality(query.lexemes) AS total,
                    -- A word in the title counts twice.
                    (SELECT count(*) FROM unnest(query.lexemes) AS word WHERE word = ANY(tsvector_to_array(title.words)))
                    + (SELECT count(*) FROM unnest(query.lexemes) AS word WHERE word = ANY(tsvector_to_array(title.words || body.words))) AS found,
                    d.title ILIKE :exact OR d.slug ILIKE :exact OR d.body ILIKE :exact AS exact,
                    ts_rank(setweight(title.words, 'A') || body.words, query.any_word, 1) AS rank
                FROM documents d
                CROSS JOIN query
                CROSS JOIN LATERAL to_tsvector('russian', d.title || ' ' || replace(d.slug, '-', ' ')) AS title(words)
                CROSS JOIN LATERAL to_tsvector('russian', d.body) AS body(words)
                WHERE d.archived_at IS NULL
            ), best AS (
                SELECT *, row_number() OVER (ORDER BY status = 'obsolete', exact DESC, found DESC, rank DESC, id) AS place
                FROM matched
                WHERE exact OR (found > 0 AND found * 2 >= total)
                ORDER BY place
                LIMIT :limit
            )
            SELECT slug, title, status, ts_headline(
                'russian', regexp_replace(body, '\]\(\?id=[0-9a-f-]+\)', ']', 'g'), any_word,
                'StartSel="", StopSel="", MaxFragments=2, MinWords=8, MaxWords=24, FragmentDelimiter=" … "'
            ) AS excerpt
            FROM best
            ORDER BY place
            SQL, ['query' => $query, 'exact' => '%'.addcslashes($query, '\\%_').'%', 'limit' => $limit]);

        return array_map(
            static fn (array $row): SearchHit => new SearchHit($row['slug'], $row['title'], DocumentStatus::from($row['status']), $row['excerpt']),
            $rows,
        );
    }

    public function revisions(string $id, int $limit): ?RevisionList
    {
        /** @var list<array{version: int, title: string, archived: bool, created_at: string}> $rows */
        $rows = $this->em->getConnection()->fetchAllAssociative(
            'SELECT version, title, archived, created_at FROM document_revisions WHERE document_id = ? ORDER BY version DESC LIMIT ?',
            [$id, $limit],
        );

        // Every saved document has at least one revision.
        return $rows ? new RevisionList(array_map(
            static fn (array $row): RevisionSummary => new RevisionSummary($row['version'], $row['title'], $row['archived'], self::time($row['created_at'])),
            $rows,
        )) : null;
    }

    public function revision(string $id, int $version): ?RevisionDetails
    {
        $revision = $this->em->find(DocumentRevision::class, ['document' => $id, 'version' => $version]);

        return $revision ? RevisionDetails::of($revision) : null;
    }

    public function tags(int $limit): TagList
    {
        /** @var list<array{code: string, documents: int}> $rows */
        $rows = $this->em->getConnection()->fetchAllAssociative(<<<'SQL'
            SELECT t.tag_code AS code, count(*) AS documents
            FROM document_tags t JOIN documents d ON d.id = t.document_id
            WHERE d.archived_at IS NULL
            GROUP BY t.tag_code ORDER BY t.tag_code COLLATE "C" LIMIT ?
            SQL, [$limit]);

        return new TagList(array_map(static fn (array $row): TagUsage => new TagUsage($row['code'], $row['documents']), $rows));
    }

    /** @param array{id: string, parent_id: ?string, slug: string, title: string, type: string, status: string, position: int, version: int, updated_at: string, archived_at: ?string, tags: string} $row */
    private function summary(array $row): DocumentSummary
    {
        /** @var list<string> $tags */
        $tags = json_decode($row['tags'], true, 2, JSON_THROW_ON_ERROR);

        return new DocumentSummary(
            $row['id'],
            $row['parent_id'],
            $row['slug'],
            $row['title'],
            $row['type'],
            DocumentStatus::from($row['status']),
            $tags,
            $row['position'],
            $row['version'],
            self::time($row['updated_at']),
            $row['archived_at'] === null ? null : self::time($row['archived_at']),
        );
    }

    private static function time(string $value): string
    {
        return Timestamp::format(new \DateTimeImmutable($value));
    }

    private function number(mixed $value): int
    {
        return is_numeric($value) ? (int) $value : throw new \UnexpectedValueException('Expected a count.');
    }
}
