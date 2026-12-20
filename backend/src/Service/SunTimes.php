<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\Sun;

/** Computed on the spot: it is faster than a cache read and needs no outside service. */
final readonly class SunTimes
{
    public function today(float $latitude, float $longitude, string $timeZone, \DateTimeImmutable $now): Sun
    {
        $zone = new \DateTimeZone($timeZone);
        $date = $now->setTimezone($zone)->format('Y-m-d');
        $noon = new \DateTimeImmutable($date.' 12:00:00 UTC');
        $info = date_sun_info($noon->getTimestamp(), $latitude, $longitude);
        // Far from Greenwich the same UTC noon can belong to the neighbouring local day.
        $shift = strcmp($date, $this->local((int) $info['transit'], $zone)->format('Y-m-d'));
        if ($shift !== 0) {
            $info = date_sun_info($noon->modify($shift > 0 ? '+1 day' : '-1 day')->getTimestamp(), $latitude, $longitude);
        }
        if (is_bool($info['sunrise']) || is_bool($info['sunset'])) {
            return new Sun($date, $info['sunrise'] === true ? 'polar_day' : 'polar_night', null, null);
        }

        return new Sun(
            $date,
            'normal',
            $this->local($info['sunrise'], $zone)->format(\DATE_ATOM),
            $this->local($info['sunset'], $zone)->format(\DATE_ATOM),
            // White nights have no civil dusk.
            is_int($info['civil_twilight_begin']) ? $this->local($info['civil_twilight_begin'], $zone)->format(\DATE_ATOM) : null,
            is_int($info['civil_twilight_end']) ? $this->local($info['civil_twilight_end'], $zone)->format(\DATE_ATOM) : null,
        );
    }

    private function local(int $timestamp, \DateTimeZone $zone): \DateTimeImmutable
    {
        return (new \DateTimeImmutable('@'.$timestamp))->setTimezone($zone);
    }
}
