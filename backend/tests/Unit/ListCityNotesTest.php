<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Dto\NoteItem;
use App\Entity\Country;
use App\Entity\Locality;
use App\Entity\Note;
use App\Entity\NoteTranslation;
use App\Entity\Tag;
use App\Exception\CityNotFound;
use App\Service\CityNotesReader;
use App\Service\ListCityNotes;
use PHPUnit\Framework\TestCase;

final class ListCityNotesTest extends TestCase
{
    public function testMapsOnlyPublicFieldsAndRequestsThreeItems(): void
    {
        $city = new Locality(new Country('VN', 'Вьетнам', 'Vietnam'), 'hue', 'Хюэ', 'Hue', true, isListed: true, timeZone: 'Asia/Ho_Chi_Minh');
        $note = new Note('a', $city, 8, 'cup', 'Title', 'Invite', ['One', 'Two'], [
            new Tag('tea', 'Чай'),
            new Tag('art', 'Искусство'),
        ], new \App\Entity\Locale('ru'));
        $reader = $this->createMock(CityNotesReader::class);
        $reader->expects(self::once())->method('findByCity')->with('hue', 3)->willReturn([$note]);

        $result = (new ListCityNotes($reader, new \Symfony\Component\Translation\Translator('ru')))('hue');

        self::assertCount(1, $result->items);
        self::assertInstanceOf(NoteItem::class, $result->items[0]);
        self::assertSame([
            'id' => 'a',
            'title' => 'Title',
            'tags' => ['Чай', 'Искусство'],
            'paragraphs' => ['One', 'Two'],
            'idea' => 'Invite',
            'illustration' => 'cup',
        ], get_object_vars($result->items[0]));
    }

    public function testKnownCityMayHaveNoNotes(): void
    {
        $reader = $this->createStub(CityNotesReader::class);
        $reader->method('findByCity')->willReturn([]);

        self::assertSame([], (new ListCityNotes($reader, new \Symfony\Component\Translation\Translator('ru')))('hue')->items);
    }

    public function testUnknownCityRaisesApplicationError(): void
    {
        $reader = $this->createStub(CityNotesReader::class);
        $reader->method('findByCity')->willReturn(null);

        $this->expectException(CityNotFound::class);
        (new ListCityNotes($reader, new \Symfony\Component\Translation\Translator('ru')))('unknown');
    }

    public function testStorageFailureIsNotAnEmptyFeed(): void
    {
        $reader = $this->createStub(CityNotesReader::class);
        $failure = new \RuntimeException('Storage unavailable');
        $reader->method('findByCity')->willThrowException($failure);

        $this->expectExceptionObject($failure);
        (new ListCityNotes($reader, new \Symfony\Component\Translation\Translator('ru')))('hue');
    }

    public function testLocalizedPreviewUsesOneLookupAndFallsBackPerNote(): void
    {
        $city = new Locality(new Country('VN', 'Вьетнам', 'Vietnam'), 'hue', 'Хюэ', 'Hue', true, isListed: true, timeZone: 'Asia/Ho_Chi_Minh');
        $tags = [new Tag('art', 'Искусство')];
        $a = new Note('a', $city, 1, 'cup', 'А', 'Идея', ['Текст'], $tags, new \App\Entity\Locale('ru'));
        $b = new Note('b', $city, 2, 'cup', 'Б', 'Идея', ['Текст'], $tags, new \App\Entity\Locale('ru'));
        $reader = $this->createMock(CityNotesReader::class);
        $reader->method('findByCity')->willReturn([$a, $b]);
        $reader->expects(self::once())->method('translations')->with([$a, $b], 'en')
            ->willReturn(['a' => new NoteTranslation($a, new \App\Entity\Locale('en'), 'A', 'Idea', ['Text'])]);

        $items = (new ListCityNotes($reader, new \Symfony\Component\Translation\Translator('ru')))->localized('hue', 'en')->items;

        self::assertSame(['A', 'Б'], array_column($items, 'title'));
        self::assertSame(['en', 'ru'], array_column($items, 'locale'));
        self::assertSame(['art'], $items[0]->tags);
        self::assertSame('Idea', $items[0]->idea);
        self::assertSame(['Текст'], $items[1]->paragraphs);
    }

    public function testEmptyPreviewSkipsTranslations(): void
    {
        $reader = $this->createMock(CityNotesReader::class);
        $reader->method('findByCity')->willReturn([]);
        $reader->expects(self::never())->method('translations');

        self::assertSame([], (new ListCityNotes($reader, new \Symfony\Component\Translation\Translator('ru')))->localized('hue', 'vi')->items);
    }
}
