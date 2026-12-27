<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Exception\RequestDenied;
use App\Service\Demo\DemoMode;
use App\Service\Events\CleanJpeg;
use App\Service\Events\EventRules;
use App\Service\Events\ReadableText;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class EventRulesTest extends TestCase
{
    /** @return iterable<string, array{string, string, string|null}> */
    public static function starts(): iterable
    {
        yield 'the last minute with the time for sign-in' => ['2026-12-26', '21:45', null];
        yield 'a minute less' => ['2026-12-26', '21:44', 'time_too_early'];
        yield 'yesterday in the city is still today in London' => ['2026-12-25', '23:00', 'time_too_early'];
        yield 'the last day' => ['2027-01-09', '23:59', null];
        yield 'a day more' => ['2027-01-10', '00:00', 'time_too_late'];
        yield 'no such time' => ['2026-12-27', '25:00', 'time_invalid'];
        yield 'no such day' => ['2027-02-29', '10:00', 'time_invalid'];
    }

    #[DataProvider('starts')]
    public function testTheClockOfTheCityDecides(string $date, string $time, ?string $reason): void
    {
        $now = new \DateTimeImmutable('2026-12-26T13:00:00Z');
        try {
            $start = (new EventRules())->start($date, $time, 'Asia/Ho_Chi_Minh', $now);
            self::assertNull($reason);
            self::assertSame($date.' '.$time.' +07:00', $start->format('Y-m-d H:i P'));
        } catch (RequestDenied $error) {
            self::assertSame($reason, $error->reason);
        }
    }

    public function testAnHourSkippedByTheClockChangeIsRefused(): void
    {
        $this->expectExceptionMessage('time_invalid');
        (new EventRules())->start('2027-03-28', '02:30', 'Europe/Berlin', new \DateTimeImmutable('2027-03-26T10:00:00Z'));
    }

    public function testRandomTypingIsNotReadable(): void
    {
        $text = new ReadableText();
        foreach (['', 'Го на закат', 'Coffee at 9?', 'Đi ăn sáng nhé', 'Игры с меня. Можно опоздать.'] as $good) {
            self::assertTrue($text->accepts($good), $good);
        }
        foreach (['...', 'ааааа', 'фывпрлдж', '12345 67890 аб', 'ну!!1'] as $bad) {
            self::assertFalse($text->accepts($bad), $bad);
        }
    }

    public function testAPhotoLosesEverythingButThePicture(): void
    {
        $jpeg = (string) base64_decode('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', true);
        $clean = new CleanJpeg();
        $plain = $clean($jpeg);
        self::assertNotNull($plain);
        $secret = "\xFF\xE1".pack('n', 2 + 14)."Exif\0\0GPS16.05";
        $dirty = substr($jpeg, 0, 2).$secret.substr($jpeg, 2).'<?php echo 1;';
        self::assertSame($plain, $clean($dirty));
        self::assertNull($clean('GIF89a'));
        self::assertNull($clean(substr($jpeg, 0, -20)));
    }

    public function testTheDemoNeverRunsInProduction(): void
    {
        self::assertTrue((new DemoMode(true, 'dev'))->enabled());
        self::assertFalse((new DemoMode(false, 'dev'))->enabled());
        self::assertFalse((new DemoMode(true, 'prod'))->enabled());
    }
}
