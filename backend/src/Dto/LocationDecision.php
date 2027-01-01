<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class LocationDecision implements ApiResult
{
    /**
     * @param array{code:string,name:string}|null $country
     * @param array{id:int,slug:string,name:string,timeZone:string,cover:array{template:string,assetPath:?string},sun:?Sun}|null $city
     * @param list<int> $nearest ids of the cities to offer instead
     */
    private function __construct(
        public string $decision,
        public ?string $reason,
        public string $source,
        public ?array $country,
        public ?array $city,
        public array $nearest = [],
    ) {
    }

    /** @param list<int> $nearest */
    public static function decline(string $source, string $reason, array $nearest = []): self
    {
        return new self('decline', $reason, $source, null, null, $nearest);
    }

    public static function approve(string $source, LocationMatch $match, ?Sun $sun = null): self
    {
        return new self('approve', null, $source, [
            'code' => $match->countryCode, 'name' => $match->countryName,
        ], [
            'id' => $match->id, 'slug' => $match->slug, 'name' => $match->name,
            'timeZone' => $match->timeZone,
            'cover' => ['template' => $match->template, 'assetPath' => $match->asset],
            'sun' => $sun,
        ]);
    }
}
