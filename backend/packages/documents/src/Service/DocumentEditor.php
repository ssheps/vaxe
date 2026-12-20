<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Psr\Clock\ClockInterface;
use Symfony\Component\Uid\Uuid;
use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\DocumentInput;
use Vaxe\Documents\Dto\DocumentUpdate;
use Vaxe\Documents\Entity\Document;
use Vaxe\Documents\Entity\DocumentContent;
use Vaxe\Documents\Entity\DocumentRevision;
use Vaxe\Documents\Exception\DocumentError;
use Vaxe\Documents\Exception\DocumentProblem;

final readonly class DocumentEditor
{
    public function __construct(private DocumentStore $store, private ClockInterface $clock)
    {
    }

    /** @throws DocumentError */
    public function create(DocumentInput $input): DocumentDetails
    {
        return $this->store->write(function () use ($input): DocumentDetails {
            $id = Uuid::v7()->toRfc4122();

            return $this->save(new Document($id, $this->content($id, $input), $this->clock->now()));
        });
    }

    /** @throws DocumentError */
    public function update(string $id, DocumentUpdate $update): DocumentDetails
    {
        return $this->store->write(function () use ($id, $update): DocumentDetails {
            $document = $this->current($id, $update->version);
            if ($document->archivedAt) {
                throw DocumentError::because(DocumentProblem::Archived);
            }
            $document->revise($this->content($id, $update->document), $this->clock->now());

            return $this->save($document);
        });
    }

    /** @throws DocumentError */
    public function archive(string $id, int $version): DocumentDetails
    {
        return $this->store->write(function () use ($id, $version): DocumentDetails {
            $document = $this->current($id, $version);
            if ($document->archivedAt) {
                throw DocumentError::because(DocumentProblem::Archived);
            }
            if ($this->store->hasActiveChildren($id)) {
                throw DocumentError::because(DocumentProblem::HasChildren);
            }
            $document->archive($this->clock->now());

            return $this->save($document);
        });
    }

    /** @throws DocumentError */
    public function restore(string $id, int $version): DocumentDetails
    {
        return $this->store->write(function () use ($id, $version): DocumentDetails {
            $document = $this->current($id, $version);
            if (!$document->archivedAt) {
                throw DocumentError::because(DocumentProblem::NotArchived);
            }
            if ($document->parent?->archivedAt) {
                throw DocumentError::because(DocumentProblem::ParentUnavailable);
            }
            $document->restore($this->clock->now());

            return $this->save($document);
        });
    }

    private function current(string $id, int $version): Document
    {
        $document = $this->store->find($id) ?? throw DocumentError::because(DocumentProblem::NotFound);
        if ($document->version !== $version) {
            throw DocumentError::because(DocumentProblem::VersionConflict);
        }

        return $document;
    }

    private function content(string $id, DocumentInput $input): DocumentContent
    {
        $sameSlug = $this->store->findBySlug($input->slug);
        if ($sameSlug && $sameSlug->id !== $id) {
            throw DocumentError::because(DocumentProblem::SlugTaken);
        }

        return new DocumentContent(
            $this->parent($id, $input->parentId),
            $input->slug,
            trim($input->title),
            $input->body,
            $input->type,
            $input->status,
            $input->position,
            $this->store->tags($input->tags),
        );
    }

    private function parent(string $id, ?string $parentId): ?Document
    {
        if ($parentId === null) {
            return null;
        }
        $parent = $this->store->find($parentId);
        if (!$parent || $parent->archivedAt) {
            throw DocumentError::because(DocumentProblem::ParentUnavailable);
        }
        for ($ancestor = $parent; $ancestor; $ancestor = $ancestor->parent) {
            if ($ancestor->id === $id) {
                throw DocumentError::because(DocumentProblem::Cycle);
            }
        }

        return $parent;
    }

    private function save(Document $document): DocumentDetails
    {
        $this->store->save($document, DocumentRevision::of($document));

        return DocumentDetails::of($document);
    }
}
