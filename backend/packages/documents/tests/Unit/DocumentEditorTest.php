<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;
use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\DocumentInput;
use Vaxe\Documents\Dto\DocumentUpdate;
use Vaxe\Documents\Exception\DocumentError;
use Vaxe\Documents\Exception\DocumentProblem;
use Vaxe\Documents\Service\DocumentEditor;

final class DocumentEditorTest extends TestCase
{
    private InMemoryDocumentStore $store;
    private DocumentEditor $editor;
    private MockClock $clock;

    protected function setUp(): void
    {
        $this->store = new InMemoryDocumentStore();
        $this->clock = new MockClock('2026-12-20T10:00:00Z');
        $this->editor = new DocumentEditor($this->store, $this->clock);
    }

    private function create(string $slug, ?string $parent = null): DocumentDetails
    {
        return $this->editor->create(new DocumentInput($slug, ucfirst($slug), parentId: $parent));
    }

    private function move(DocumentDetails $document, ?string $parent): DocumentDetails
    {
        return $this->editor->update($document->id, new DocumentUpdate(
            $document->version,
            new DocumentInput($document->slug, $document->title, parentId: $parent),
        ));
    }

    /** @param callable(): mixed $action */
    private function assertRefused(DocumentProblem $problem, callable $action): void
    {
        $saved = count($this->store->revisions);
        try {
            $action();
        } catch (DocumentError $error) {
            self::assertSame($problem, $error->problem);
            self::assertCount($saved, $this->store->revisions, 'A refused change must not be saved');

            return;
        }
        self::fail('Expected '.$problem->value);
    }

    public function testEveryChangeKeepsARevision(): void
    {
        $first = $this->editor->create(new DocumentInput('rules', ' Rules ', 'v1', tags: ['php', 'backend']));
        $this->clock->sleep(60);
        $second = $this->editor->update($first->id, new DocumentUpdate(1, new DocumentInput('rules', 'Rules', 'v2', tags: ['php', 'api'])));

        self::assertSame('Rules', $first->title);
        self::assertSame(['backend', 'php'], $first->tags);
        self::assertSame(['api', 'php'], $second->tags);
        self::assertSame(2, $second->version);
        self::assertSame('2026-12-20T10:00:00Z', $second->createdAt);
        self::assertSame('2026-12-20T10:01:00Z', $second->updatedAt);
        self::assertSame(['v1', 'v2'], array_column($this->store->revisions, 'body'));
        self::assertSame([['backend', 'php'], ['api', 'php']], array_column($this->store->revisions, 'tags'));
    }

    public function testStaleEditorCannotOverwriteANewerVersion(): void
    {
        $document = $this->create('rules');
        $this->move($document, null);

        $this->assertRefused(DocumentProblem::VersionConflict, fn () => $this->move($document, null));
        $this->assertRefused(DocumentProblem::VersionConflict, fn () => $this->editor->archive($document->id, 1));
    }

    public function testDocumentCannotMoveIntoItsOwnBranch(): void
    {
        $root = $this->create('root');
        $child = $this->create('child', $root->id);
        $leaf = $this->create('leaf', $child->id);

        $this->assertRefused(DocumentProblem::Cycle, fn () => $this->move($root, $root->id));
        $this->assertRefused(DocumentProblem::Cycle, fn () => $this->move($root, $leaf->id));
        self::assertSame($root->id, $this->move($leaf, $root->id)->parentId);
    }

    public function testEntityItselfRejectsACycle(): void
    {
        $root = $this->store->documents[$this->create('root')->id];
        $child = $this->store->documents[$this->create('child', $root->id)->id];

        $this->expectException(\DomainException::class);
        $root->revise(new \Vaxe\Documents\Entity\DocumentContent($child, 'root', 'Root', '', 'page', $root->status, 0, []), $this->clock->now());
    }

    public function testParentMustExistAndBeActive(): void
    {
        $parent = $this->create('parent');
        $this->editor->archive($parent->id, 1);

        $this->assertRefused(DocumentProblem::ParentUnavailable, fn () => $this->create('child', $parent->id));
        $this->assertRefused(DocumentProblem::ParentUnavailable, fn () => $this->create('child', '00000000-0000-7000-8000-000000000000'));
    }

    public function testSlugIsUniqueEvenAgainstArchivedDocuments(): void
    {
        $document = $this->create('rules');
        $this->move($document, null);
        $this->editor->archive($document->id, 2);

        $this->assertRefused(DocumentProblem::SlugTaken, fn () => $this->create('rules'));
    }

    public function testArchivingIsReversibleAndNeverHidesAnActiveBranch(): void
    {
        $parent = $this->create('parent');
        $child = $this->create('child', $parent->id);

        $this->assertRefused(DocumentProblem::HasChildren, fn () => $this->editor->archive($parent->id, 1));
        self::assertNotNull($this->editor->archive($child->id, 1)->archivedAt);
        $this->editor->archive($parent->id, 1);
        $this->assertRefused(DocumentProblem::Archived, fn () => $this->editor->archive($child->id, 2));
        $this->assertRefused(DocumentProblem::ParentUnavailable, fn () => $this->editor->restore($child->id, 2));
        $this->editor->restore($parent->id, 2);
        self::assertNull($this->editor->restore($child->id, 2)->archivedAt);
        $this->assertRefused(DocumentProblem::NotArchived, fn () => $this->editor->restore($child->id, 3));
    }

    public function testArchivedDocumentIsReadOnlyAndUnknownOneIsReported(): void
    {
        $document = $this->create('rules');
        $archived = $this->editor->archive($document->id, 1);

        $this->assertRefused(DocumentProblem::Archived, fn () => $this->move($archived, null));
        $this->assertRefused(DocumentProblem::NotFound, fn () => $this->editor->archive('00000000-0000-7000-8000-000000000000', 1));
    }

    public function testStorageFailureIsNotHidden(): void
    {
        $this->store->broken = true;
        $this->expectExceptionMessage('Storage is down');
        $this->create('rules');
    }
}
