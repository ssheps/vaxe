<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class SupportedLocations implements ApiResult
{
    /** @param list<array{code:string,name:string,cities:list<array{id:int,name:string,slug:string,timeZone:string,autoDetect:bool}>}> $countries */
    public function __construct(public array $countries)
    {
    }
}
