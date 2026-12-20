<?php

declare(strict_types=1);

namespace Vaxe\Documents\Tests\Unit;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Vaxe\Documents\Exception\TransferError;
use Vaxe\Documents\Service\DocumentArchive;
use Vaxe\Documents\Service\DocumentDump;
use Vaxe\Documents\Service\DocumentTransfer;

final class DocumentTransferTest extends TestCase
{
    public function testExportedFileReturnsTheSameRows(): void
    {
        $dump = new DocumentDump([['id' => 'a', 'title' => 'Правила']], [['tag_code' => 'php']], [['version' => 1]]);
        $archive = $this->createMock(DocumentArchive::class);
        $archive->method('read')->willReturn($dump);
        $archive->expects(self::once())->method('fill')->with(self::equalTo($dump));
        $transfer = new DocumentTransfer($archive);

        self::assertSame(['documents' => 1, 'tags' => 1, 'revisions' => 1], $transfer->import($transfer->export()));
    }

    /** @return iterable<string, array{string}> */
    public static function broken(): iterable
    {
        yield 'truncated' => ['{"format":"vaxe-documents/1"'];
        yield 'another format' => ['{"format":"vaxe-documents/2"}'];
        yield 'not an object' => ['[]'];
        yield 'missing list' => ['{"format":"vaxe-documents/1","documents":[]}'];
        yield 'broken row' => ['{"format":"vaxe-documents/1","documents":[1],"tags":[],"revisions":[]}'];
        yield 'lost rows' => ['{"format":"vaxe-documents/1","counts":{"documents":1,"tags":0,"revisions":0},"documents":[],"tags":[],"revisions":[]}'];
    }

    #[DataProvider('broken')]
    public function testBrokenFileNeverReachesTheDatabase(string $file): void
    {
        $archive = $this->createMock(DocumentArchive::class);
        $archive->expects(self::never())->method('fill');
        $this->expectException(TransferError::class);
        new DocumentTransfer($archive)->import($file);
    }
}
