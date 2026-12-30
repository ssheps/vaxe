<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Dto\Legal\LegalText;
use App\Exception\InvalidLegalText;
use App\Exception\RequestDenied;
use App\Service\Legal\ImportLegalTexts;
use App\Service\Legal\LegalDocuments;
use App\Service\Legal\LegalStore;
use App\Service\UnitOfWork;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;

final class LegalDocumentsTest extends TestCase
{
    private function text(string $code, int $version, bool $draft, string $body = 'Text'): LegalText
    {
        return new LegalText($code, $version, 'ru', 'Title', $body, '2026-12-01T00:00:00Z', $draft);
    }

    /** @param list<LegalText> $texts */
    private function store(array $texts = []): LegalStore
    {
        return new class($texts) implements LegalStore {
            /** @param list<LegalText> $texts */
            public function __construct(private array $texts)
            {
            }

            public function current(\DateTimeImmutable $now, bool $withDrafts): array
            {
                $found = [];
                foreach ($this->texts as $text) {
                    if ($withDrafts || !$text->draft) {
                        $found[$text->code] = max($found[$text->code] ?? 0, $text->version);
                    }
                }

                return $found;
            }

            public function find(string $code, int $version, string $locale): ?LegalText
            {
                return array_find($this->texts, static fn (LegalText $text): bool => [$text->code, $text->version, $text->locale] === [$code, $version, $locale]);
            }

            public function add(LegalText $text): bool
            {
                if ($this->find($text->code, $text->version, $text->locale) !== null) {
                    return false;
                }
                $this->texts[] = $text;

                return true;
            }
        };
    }

    public function testADraftNeverCountsInProduction(): void
    {
        $store = $this->store([$this->text('terms', 1, false), $this->text('terms', 2, true), $this->text('data', 1, true)]);
        $clock = new MockClock('2026-12-27');
        self::assertSame(
            [['code' => 'terms', 'version' => 2], ['code' => 'data', 'version' => 1]],
            (new LegalDocuments($store, $clock, 'dev'))->current(),
        );
        $production = new LegalDocuments($store, $clock, 'prod');
        self::assertNull($production->current(), 'One approved document is not enough.');
        self::assertSame(1, $production->show('ru', 'terms')->version);
        $this->expectExceptionObject(new RequestDenied('document_not_found', 404));
        $production->show('ru', 'terms', 2);
    }

    public function testAnotherImportOfTheSameVersionNeedsTheSameWords(): void
    {
        $work = new class implements UnitOfWork {
            public function run(\Closure $work): mixed
            {
                return $work();
            }
        };
        $import = new ImportLegalTexts($this->store(), $work);
        self::assertSame(1, $import([$this->text('terms', 1, true)]));
        self::assertSame(0, $import([$this->text('terms', 1, true)]));
        self::assertSame(1, $import([$this->text('terms', 2, true, 'Other')]));
        $this->expectException(InvalidLegalText::class);
        $import([$this->text('terms', 1, true, 'Other')]);
    }
}
