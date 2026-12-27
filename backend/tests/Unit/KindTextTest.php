<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Service\Moderation\KindText;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class KindTextTest extends TestCase
{
    #[DataProvider('unkind')]
    public function testThreatsHatredAndInsultsAreStopped(string $text): void
    {
        self::assertFalse((new KindText())->accepts($text));
    }

    /** @return iterable<string, array{string}> */
    public static function unkind(): iterable
    {
        yield from self::each(
            'Я тебя ненавижу, пусть ты сдохнешь мразь!',
            'ненавижу вас всех',
            'НЕНАВИЖУ ТЕБЯ',
            'Ненавииижу тебя',
            'Чтоб вы сдохли',
            'с д о х н и',
            'С.д.о.х.н.и!',
            'cдoxни',
            "сдох\u{200B}ни",
            'Приходи, я тебя убью',
            'Убью тебя, если опоздаешь',
            'Убей себя',
            'Бей хохлов',
            'Смерть всем... смерть евреям',
            'Ненавижу этих мигрантов',
            'Китайцы — не люди',
            'Кавказцам вход запрещён',
            'Чурки, вон отсюда',
            'Собираемся против жидов',
            'Только без пидорасов',
            'Пошёл ты на хуй',
            'Ты просто тупая тварь',
            'Ты, урод, не приходи',
            'I hate you',
            "I'll kill you",
            'KYS',
            'Death to all muslims',
            'Immigrants are vermin',
            'You are a stupid bitch',
            'No women allowed',
            'Tao giết mày',
            'Mày chết đi',
            'Đồ chó',
        );
    }

    #[DataProvider('kind')]
    public function testOrdinaryInvitationsPass(string $text): void
    {
        self::assertTrue((new KindText())->accepts($text));
    }

    /** @return iterable<string, array{string}> */
    public static function kind(): iterable
    {
        yield from self::each(
            '',
            'Го на завтрак',
            'Ненавижу рано вставать, поэтому завтрак в 11. Вас жду!',
            'Ненавижу русские сериалы, люблю корейские',
            'Смотрим «Фантастические твари» и «Бесславных ублюдков»',
            'Играем в мафию: ночью мафия убивает, днём город судит',
            'Настолки: убей время с нами',
            'Едим хачапури и жидкий суп, потом чай с хохломской посудой',
            'Русским языком владею, вьетнамцам рады, женщины и мужчины приходят вместе',
            'Иди к мосту, мы с собакой',
            'Дом 14/88, вход со двора',
            'Не бойтесь потеряться, я в красной кепке',
            'Команда и рубашки с меня, подстрахую',
            'Стендап «Дурак и дороги»',
            'I hate mornings, so breakfast is at 11',
            'Kill Bill night. You are welcome',
            'We play Death Stranding',
            'Women and men of any age',
            'Cà phê sáng, ăn bánh óc chó',
            'Dắt chó đi dạo, mày mò nấu phở',
            'Xem phim về cái chết của Stalin',
        );
    }

    /** @return iterable<string, array{string}> */
    private static function each(string ...$texts): iterable
    {
        foreach ($texts as $text) {
            yield $text => [$text];
        }
    }
}
