<?php

declare(strict_types=1);

namespace App\Service\Events;

use App\Exception\RequestDenied;

/** The limits of a simple event. The client gets them with the config of the city and does not repeat them. */
final readonly class EventRules
{
    public const int LEAD_MINUTES = 120;
    public const int DAYS = 14;
    public const int TITLE = 70;
    public const int ABOUT = 500;
    public const int COMMENT = 300;
    /** While a guest signs in, the time they have chosen goes on running out. */
    private const int SIGN_IN_MINUTES = 15;
    /** How long a meeting lasts for us: after that we ask how it went. */
    public const int MEETING_MINUTES = 180;

    /** @return array{leadMinutes: int, days: int, title: int, about: int, comment: int} */
    public static function limits(): array
    {
        return [
            'leadMinutes' => self::LEAD_MINUTES, 'days' => self::DAYS,
            'title' => self::TITLE, 'about' => self::ABOUT, 'comment' => self::COMMENT,
        ];
    }

    /** @throws RequestDenied */
    public function start(string $date, string $time, string $timeZone, \DateTimeImmutable $now): \DateTimeImmutable
    {
        $zone = new \DateTimeZone($timeZone);
        $start = \DateTimeImmutable::createFromFormat('!Y-m-d H:i', $date.' '.$time, $zone);
        // An impossible date or an hour skipped by the clock change comes back different.
        if (!$start || $start->format('Y-m-d H:i') !== $date.' '.$time) {
            throw new RequestDenied('time_invalid', 422);
        }
        if ($start < $now->modify('+'.(self::LEAD_MINUTES - self::SIGN_IN_MINUTES).' minutes')) {
            throw new RequestDenied('time_too_early', 422);
        }
        $last = $now->setTimezone($zone)->setTime(0, 0)->modify('+'.self::DAYS.' days');
        if ($start->setTime(0, 0) > $last) {
            throw new RequestDenied('time_too_late', 422);
        }

        return $start;
    }

    /** @return 'upcoming'|'running'|'past' */
    public static function phase(int $startsAt, int $now): string
    {
        return match (true) {
            $now < $startsAt => 'upcoming',
            $now < $startsAt + self::MEETING_MINUTES * 60 => 'running',
            default => 'past',
        };
    }
}
