<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class LocationDecision implements ApiResult
{
    /**
     * @param array{code:string,name:string}|null $country
     * @param array{id:int,slug:string,name:string,timeZone:string,cover:array{template:string,assetPath:?string}}|null $city
     */
    private function __construct(
        public string $decision,
        public ?string $reason,
        public string $source,
        public ?array $country,
        public ?array $city,
    ) {
    }

    public static function decline(string $source, string $reason): self
    {
        return new self('decline', $reason, $source, null, null);
    }

    public static function approve(string $source, LocationMatch $match): self
    {
        return new self('approve', null, $source, [
            'code' => $match->countryCode, 'name' => $match->countryName,
        ], [
            'id' => $match->id, 'slug' => $match->slug, 'name' => $match->name,
            'timeZone' => $match->timeZone,
            'cover' => ['template' => $match->template, 'assetPath' => $match->asset],
        ]);
    }
}
