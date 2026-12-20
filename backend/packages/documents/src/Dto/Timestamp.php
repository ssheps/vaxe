<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

final class Timestamp
{
    public static function format(\DateTimeImmutable $time): string
    {
        return $time->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d\TH:i:s\Z');
    }
}
