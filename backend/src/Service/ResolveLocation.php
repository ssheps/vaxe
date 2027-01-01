<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\LocationDecision;
use App\Dto\LocationQuery;
use App\Exception\LocationError;
use Symfony\Component\Clock\ClockInterface;

final readonly class ResolveLocation
{
    /** As many buttons as a guest reads at a glance. */
    private const int OFFERED = 3;

    public function __construct(private LocationDirectory $directory, private ClockInterface $clock, private SunTimes $sun)
    {
    }

    public function __invoke(LocationQuery $input, string $locale): LocationDecision
    {
        if ($input->capturedAt !== null) {
            $age = $this->clock->now()->getTimestamp() - $input->capturedAt->getTimestamp();
            if ($age < -30) {
                throw new LocationError();
            }
            if ($age > 120 || $input->accuracyMeters > 1500) {
                return LocationDecision::decline('browser', $age > 120 ? 'stale_position' : 'low_accuracy');
            }
        }
        $rows = $this->directory->visible($locale, $input);
        if (!$rows) {
            return $input->cityId !== null
                ? LocationDecision::decline($input->source, 'city_unavailable')
                : LocationDecision::decline(
                    $input->source,
                    'outside_coverage',
                    $this->directory->nearest($input, self::OFFERED),
                );
        }
        if (count($rows) > 1 || $rows[0]->ambiguous) {
            return LocationDecision::decline($input->source, 'ambiguous_location');
        }

        $city = $rows[0];
        // The point belongs to the city area, never to the guest.
        $sun = $city->latitude !== null && $city->longitude !== null
            ? $this->sun->today($city->latitude, $city->longitude, $city->timeZone, $this->clock->now())
            : null;

        return LocationDecision::approve($input->source, $city, $sun);
    }
}
