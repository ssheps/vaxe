<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Vaxe\Documents\Dto\DocumentList;
use Vaxe\Documents\Dto\DocumentQuery;
use Vaxe\Documents\Dto\RevisionList;
use Vaxe\Documents\Dto\TagList;
use Vaxe\Documents\Exception\DocumentError;
use Vaxe\Documents\Exception\DocumentProblem;
use Vaxe\Documents\Service\DocumentLibrary;
use Vaxe\Documents\Service\DocumentReader;

final class DocumentLibraryTest extends TestCase
{
    public function testEmptyResultsDifferFromMissingDocuments(): void
    {
        $reader = $this->createMock(DocumentReader::class);
        $reader->method('list')->willReturn(new DocumentList([], 0));
        $reader->method('get')->willReturn(null);
        $reader->method('revision')->willReturn(null);
        $reader->expects(self::once())->method('revisions')->with('id', 100)->willReturn(new RevisionList([]));
        $reader->expects(self::once())->method('tags')->with(500)->willReturn(new TagList([]));
        $library = new DocumentLibrary($reader);

        self::assertSame([], $library->list(new DocumentQuery())->items);
        self::assertSame([], $library->revisions('id')->items);
        self::assertSame([], $library->tags()->items);
        $problems = [];
        foreach ([fn () => $library->get('id'), fn () => $library->revision('id', 1)] as $read) {
            try {
                $read();
            } catch (DocumentError $error) {
                $problems[] = $error->problem;
            }
        }
        self::assertSame([DocumentProblem::NotFound, DocumentProblem::RevisionNotFound], $problems);
    }
}
