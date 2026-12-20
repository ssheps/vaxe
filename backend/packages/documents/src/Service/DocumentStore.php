<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Vaxe\Documents\Entity\Document;
use Vaxe\Documents\Entity\DocumentRevision;
use Vaxe\Documents\Entity\Tag;

/** Write side. All methods except write() must be called inside write(). */
interface DocumentStore
{
    /**
     * Runs one change in a transaction. Changes are serialised, because a tree
     * invariant spans several rows. Nothing is saved when the callback throws.
     *
     * @template T
     * @param callable(): T $change
     * @return T
     */
    public function write(callable $change): mixed;

    public function find(string $id): ?Document;

    public function findBySlug(string $slug): ?Document;

    public function hasActiveChildren(string $id): bool;

    /**
     * Returns shared tags and registers the missing ones.
     *
     * @param list<string> $codes
     * @return list<Tag>
     */
    public function tags(array $codes): array;

    public function save(Document $document, DocumentRevision $revision): void;
}
