<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Unit;

use PHPUnit\Framework\TestCase;
use Vaxe\Documents\Dto\DocumentList;
use Vaxe\Documents\Dto\DocumentSummary;
use Vaxe\Documents\Dto\SearchHit;
use Vaxe\Documents\Entity\DocumentStatus;
use Vaxe\Documents\Exception\DocumentError;
use Vaxe\Documents\Service\DocumentReader;
use Vaxe\Documents\Service\DocumentText;

final class DocumentTextTest extends TestCase
{
    public function testOutlineKeepsDocumentsWhoseParentIsNotListedAndTellsAboutTheRest(): void
    {
        $reader = $this->createStub(DocumentReader::class);
        $reader->method('list')->willReturn(new DocumentList([
            $this->summary('child', 'root'), $this->summary('root', null), $this->summary('lost', 'missing', DocumentStatus::Draft),
        ], 5));

        self::assertSame(
            "- root: root\n  - child: child\n- lost: lost [черновик]\nЕщё документов: 2. Найдите их поиском.\n",
            new DocumentText($reader)->find(' ')->text,
        );
    }

    public function testSearchIsLimitedAndPrintsEachExcerptOnOneLine(): void
    {
        $reader = $this->createMock(DocumentReader::class);
        $reader->expects(self::exactly(2))->method('search')->with('kafka', 8)->willReturnOnConsecutiveCalls(
            [new SearchHit('a', 'A', DocumentStatus::Active, "one\n\n two"), new SearchHit('b', 'B', DocumentStatus::Obsolete, '')],
            [],
        );
        $text = new DocumentText($reader);

        self::assertSame("- a: A\n  one two\n- b: B [устарело]\n", $text->find(' kafka ')->text);
        self::assertStringStartsWith('Ничего не найдено', $text->find('kafka')->text);
    }

    public function testUnknownAddressIsRefused(): void
    {
        $this->expectException(DocumentError::class);
        new DocumentText($this->createStub(DocumentReader::class))->read('missing');
    }

    private function summary(string $id, ?string $parent, DocumentStatus $status = DocumentStatus::Active): DocumentSummary
    {
        return new DocumentSummary($id, $parent, $id, $id, 'page', $status, [], 0, 1, '2026-12-20T10:00:00Z', null);
    }
}
