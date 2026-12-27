<?php

declare(strict_types=1);

namespace App\Dto;

/** The result asks to change cookies of the browser. They never get into the body. */
interface CarriesCookies extends ApiResult
{
    /** @return list<CookieChange> */
    public function cookies(): array;
}
