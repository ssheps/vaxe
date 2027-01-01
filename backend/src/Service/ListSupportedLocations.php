<?php

declare(strict_types=1);

namespace App\Service;

use App\Dto\SupportedLocations;
use App\Exception\LocationError;

final readonly class ListSupportedLocations
{
    public function __construct(private LocationDirectory $directory)
    {
    }

    public function __invoke(string $locale): SupportedLocations
    {
        $rows = $this->directory->visible($locale);
        if (count($rows) > LocationDirectory::LIMIT) {
            throw new LocationError('location_unavailable', 503);
        }
        $countries = [];
        foreach ($rows as $row) {
            $countries[$row->countryCode] ??= [
                'code' => $row->countryCode, 'name' => $row->countryName, 'cities' => [],
            ];
            $countries[$row->countryCode]['cities'][] = [
                'id' => $row->id, 'slug' => $row->slug, 'name' => $row->name,
                'timeZone' => $row->timeZone, 'autoDetect' => $row->autoDetect,
            ];
        }

        return new SupportedLocations(array_values($countries));
    }
}
