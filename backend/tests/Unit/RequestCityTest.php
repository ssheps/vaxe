<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Dto\CityRequestInput;
use App\Dto\GenerationRequest;
use App\Exception\CityNotFound;
use App\Service\CityRequests;
use App\Service\GenerationStore;
use App\Service\RequestCity;
use App\Service\RequestCityGeneration;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;

final class RequestCityTest extends TestCase
{
    public function testApprovedFactsStartOnePreparation(): void
    {
        $requests = $this->createMock(CityRequests::class);
        $requests->expects(self::once())->method('add')->with('da-nang', 'guest@example.com', 'ru')->willReturn(2);
        $requests->method('isPrepared')->willReturn(false);
        $requests->expects(self::once())->method('markPrepared')->with(2, 'batch');
        $store = $this->createMock(GenerationStore::class);
        $store->expects(self::exactly(2))->method('schedule')->willReturnCallback(
            static fn (GenerationRequest $r): array => ['status' => $r->dryRun ? 'planned' : 'accepted', 'batchId' => $r->dryRun ? null : 'batch'],
        );
        self::assertSame('accepted', $this->submit($requests, $store));
    }

    public function testPreparedCityIsNotPreparedAgain(): void
    {
        $requests = $this->createMock(CityRequests::class);
        $requests->expects(self::once())->method('add')->willReturn(2);
        $requests->method('isPrepared')->willReturn(true);
        $requests->expects(self::never())->method('markPrepared');
        $store = $this->createMock(GenerationStore::class);
        $store->expects(self::never())->method('schedule');
        self::assertSame('accepted', $this->submit($requests, $store));
    }

    public function testDisabledGenerationDoesNotLoseTheAddress(): void
    {
        foreach ([new \InvalidArgumentException('generation_locale_disabled'), new \DomainException('quota_exceeded')] as $error) {
            $requests = $this->createMock(CityRequests::class);
            $requests->expects(self::once())->method('add')->willReturn(2);
            $requests->expects(self::never())->method('markPrepared');
            $store = $this->createMock(GenerationStore::class);
            $store->expects(self::once())->method('schedule')->willThrowException($error);
            self::assertSame('accepted', $this->submit($requests, $store));
        }
    }

    public function testMissingFactsStopAfterTheRehearsal(): void
    {
        $requests = $this->createMock(CityRequests::class);
        $requests->expects(self::once())->method('add')->willReturn(2);
        $requests->expects(self::never())->method('markPrepared');
        $store = $this->createMock(GenerationStore::class);
        $store->expects(self::once())->method('schedule')->willReturn(['status' => 'blocked', 'batchId' => null]);
        self::assertSame('accepted', $this->submit($requests, $store));
    }

    public function testHiddenCityAcceptsNothing(): void
    {
        $requests = $this->createMock(CityRequests::class);
        $requests->expects(self::once())->method('add')->willReturn(null);
        $store = $this->createMock(GenerationStore::class);
        $store->expects(self::never())->method('schedule');
        $this->expectException(CityNotFound::class);
        $this->submit($requests, $store);
    }

    private function submit(CityRequests $requests, GenerationStore $store): string
    {
        $service = new RequestCity($requests, new RequestCityGeneration($store), new NullLogger());

        return $service('da-nang', 'ru', new CityRequestInput(' Guest@Example.com '))->status;
    }
}
