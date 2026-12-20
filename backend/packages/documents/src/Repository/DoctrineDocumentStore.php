<?php

declare(strict_types=1);

namespace Vaxe\Documents\Repository;

use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;
use Vaxe\Documents\Entity\Document;
use Vaxe\Documents\Entity\DocumentRevision;
use Vaxe\Documents\Entity\Tag;
use Vaxe\Documents\Service\DocumentStore;

final readonly class DoctrineDocumentStore implements DocumentStore
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    public function write(callable $change): mixed
    {
        return $this->em->wrapInTransaction(function () use ($change): mixed {
            // Held until commit. Two concurrent moves could otherwise close a cycle.
            $this->em->getConnection()->executeStatement("SELECT pg_advisory_xact_lock(hashtext('vaxe_documents'))");

            return $change();
        });
    }

    public function find(string $id): ?Document
    {
        return $this->em->find(Document::class, $id, LockMode::PESSIMISTIC_WRITE);
    }

    public function findBySlug(string $slug): ?Document
    {
        return $this->em->getRepository(Document::class)->findOneBy(['slug' => $slug]);
    }

    public function hasActiveChildren(string $id): bool
    {
        return (bool) $this->em->getConnection()->fetchOne(
            'SELECT EXISTS (SELECT FROM documents WHERE parent_id = ? AND archived_at IS NULL)',
            [$id],
        );
    }

    public function tags(array $codes): array
    {
        $tags = [];
        foreach ($codes as $code) {
            $this->em->getConnection()->executeStatement('INSERT INTO tags (code) VALUES (?) ON CONFLICT DO NOTHING', [$code]);
            $tags[] = $this->em->find(Tag::class, $code) ?? throw new \LogicException('The tag was just registered.');
        }

        return $tags;
    }

    public function save(Document $document, DocumentRevision $revision): void
    {
        $this->em->persist($document);
        $this->em->persist($revision);
        $this->em->flush();
    }
}
