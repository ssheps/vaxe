<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Dto\GenerationJob;
use App\Dto\GenerationRequest;
use App\Service\DraftGenerator;
use App\Service\GenerationStore;
use App\Service\RunGenerationJob;
use PHPUnit\Framework\TestCase;

final class GenerationTest extends TestCase
{
    public function testLocaleIsRequiredOnlyForArticles(): void
    {
        self::assertSame(['cover'], (new GenerationRequest('city_view', ['Hanoi'], 'VN', null, 1))->slots());
        self::assertSame(['solo','skill'], (new GenerationRequest('articles', ['Hanoi'], 'VN', 'en', 2))->slots());
        $this->expectException(\InvalidArgumentException::class);
        new GenerationRequest('articles', ['Hanoi'], 'VN', null, 1);
    }

    public function testWrongLanguageNeverCreatesAnArtifact(): void
    {
        $store = $this->createMock(GenerationStore::class);
        $store->method('claim')->willReturn(['slot' => 'solo', 'locale' => 'en']);
        $store->expects(self::once())->method('finish')->with('test', 'insufficient', 'language_mismatch', null);
        $generator = $this->createStub(DraftGenerator::class);
        $generator->method('generate')->willReturn(['status' => 'draft', 'locale' => 'ru']);
        (new RunGenerationJob($store, $generator))(new GenerationJob('test'));
    }
}
