<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Unit;

use Vaxe\Documents\Entity\Document;
use Vaxe\Documents\Entity\DocumentRevision;
use Vaxe\Documents\Entity\Tag;
use Vaxe\Documents\Service\DocumentStore;

final class InMemoryDocumentStore implements DocumentStore
{
    /** @var array<string, Document> */
    public array $documents = [];
    /** @var list<DocumentRevision> */
    public array $revisions = [];
    /** @var array<string, Tag> */
    private array $tags = [];
    public bool $broken = false;

    public function write(callable $change): mixed
    {
        return $change();
    }

    public function find(string $id): ?Document
    {
        return $this->documents[$id] ?? null;
    }

    public function findBySlug(string $slug): ?Document
    {
        return array_find($this->documents, static fn (Document $document): bool => $document->slug === $slug);
    }

    public function hasActiveChildren(string $id): bool
    {
        return array_any($this->documents, static fn (Document $child): bool => $child->parent?->id === $id && !$child->archivedAt);
    }

    public function tags(array $codes): array
    {
        return array_map(fn (string $code): Tag => $this->tags[$code] ??= new Tag($code), $codes);
    }

    public function save(Document $document, DocumentRevision $revision): void
    {
        if ($this->broken) {
            throw new \RuntimeException('Storage is down');
        }
        $this->documents[$document->id] = $document;
        $this->revisions[] = $revision;
    }
}
