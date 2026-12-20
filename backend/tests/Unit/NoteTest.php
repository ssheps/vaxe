<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Entity\Country;
use App\Entity\Locality;
use App\Entity\Note;
use App\Entity\Tag;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class NoteTest extends TestCase
{
    /** @return iterable<string, array{array<mixed>, list<Tag>}> */
    public static function invalidContent(): iterable
    {
        $tag = new Tag('sport', 'Спорт');
        yield 'missing tags' => [['Text'], []];
        yield 'duplicate tag code' => [['Text'], [$tag, new Tag('sport', 'Sport')]];
        yield 'empty body' => [[], [$tag]];
        yield 'blank paragraph' => [['Text', ' '], [$tag]];
        yield 'non-string' => [[123], [$tag]];
        yield 'object instead of list' => [['key' => 'Text'], [$tag]];
    }

    /**
     * @param array<mixed> $paragraphs
     * @param list<Tag> $tags
     */
    #[DataProvider('invalidContent')]
    public function testRejectsInvalidContent(array $paragraphs, array $tags): void
    {
        $city = new Locality(new Country('VN', 'Вьетнам', 'Vietnam'), 'hue', 'Хюэ', 'Hue', true, isListed: true, timeZone: 'Asia/Ho_Chi_Minh');

        $this->expectException(\InvalidArgumentException::class);
        new Note('a', $city, 1, 'cup', 'Title', 'Invite', $paragraphs, $tags, new \App\Entity\Locale('ru'));
    }
}
