<?php

declare(strict_types=1);

namespace App\Repository;

use App\Service\Events\PhotoStore;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Filesystem\Filesystem;

/** Rows are in PostgreSQL, files are outside the public directory: only PHP hands them out. */
final readonly class PhotoFiles implements PhotoStore
{
    public function __construct(
        private Connection $db,
        private Filesystem $files,
        #[Autowire('%photos.directory%')] private string $directory,
    ) {
    }

    public function add(string $id, string $accountId, bool $approved, string $bytes, \DateTimeImmutable $now): void
    {
        // The file goes first: a row without a file would be a broken picture.
        $this->files->dumpFile($this->path($id), $bytes);
        $this->db->executeStatement(
            'INSERT INTO photos(id,account_id,approved,bytes,created_at) VALUES(?,?,?,?,?)',
            [$id, $accountId, $approved, strlen($bytes), $now],
            [2 => Types::BOOLEAN, 4 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function find(string $id): ?array
    {
        $row = $this->db->fetchAssociative('SELECT id,account_id,approved FROM photos WHERE id=?', [$id]);

        return $row === false ? null : ['id' => $row['id'], 'accountId' => $row['account_id'], 'approved' => (bool) $row['approved']];
    }

    public function read(string $id): ?string
    {
        return $this->files->exists($this->path($id)) ? $this->files->readFile($this->path($id)) : null;
    }

    public function addedSince(string $accountId, \DateTimeImmutable $since): int
    {
        return (int) $this->db->fetchOne(
            'SELECT count(*) FROM photos WHERE account_id=? AND created_at>?',
            [$accountId, $since],
            [1 => Types::DATETIMETZ_IMMUTABLE],
        );
    }

    public function uses(string $id, ?string $viewerId): array
    {
        $row = $this->db->fetchAssociative(<<<'SQL'
            SELECT EXISTS (SELECT 1 FROM events WHERE photo_id=:id AND status IN ('published','cancelled')) AS cover,
                EXISTS (SELECT 1 FROM events e JOIN event_participants p ON p.event_id=e.id
                    WHERE e.how_photo_id=:id AND p.account_id=CAST(:viewer AS uuid) AND p.status='going') AS hint
            SQL, ['id' => $id, 'viewer' => $viewerId]);

        return ['cover' => (bool) ($row['cover'] ?? false), 'hint' => (bool) ($row['hint'] ?? false)];
    }

    public function removeStale(\DateTimeImmutable $endedBefore, \DateTimeImmutable $unusedSince): int
    {
        $ids = $this->db->fetchFirstColumn(<<<'SQL'
            DELETE FROM photos p WHERE
                EXISTS (SELECT 1 FROM events e WHERE e.how_photo_id=p.id AND e.starts_at<:ended)
                OR (p.created_at<:unused AND NOT EXISTS (SELECT 1 FROM events e WHERE p.id IN (e.photo_id, e.how_photo_id)))
            RETURNING p.id
            SQL, ['ended' => $endedBefore, 'unused' => $unusedSince], [
                'ended' => Types::DATETIMETZ_IMMUTABLE, 'unused' => Types::DATETIMETZ_IMMUTABLE,
            ]);
        $this->files->remove(array_map(fn (mixed $id): string => $this->path((string) $id), $ids));

        return count($ids);
    }

    private function path(string $id): string
    {
        return $this->directory.'/'.substr($id, -2).'/'.$id.'.jpg';
    }
}
