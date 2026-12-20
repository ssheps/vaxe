<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\LocationDecision;
use App\Dto\LocationQuery;
use App\Exception\LocationError;
use Symfony\Component\Clock\ClockInterface;

final readonly class ResolveLocation
{
    public function __construct(private LocationDirectory $directory, private ClockInterface $clock)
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
            return LocationDecision::decline($input->source, $input->cityId ? 'city_unavailable' : 'outside_coverage');
        }
        if (count($rows) > 1 || $rows[0]->ambiguous) {
            return LocationDecision::decline($input->source, 'ambiguous_location');
        }

        return LocationDecision::approve($input->source, $rows[0]);
    }
}
