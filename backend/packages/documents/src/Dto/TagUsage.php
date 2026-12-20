<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

final readonly class TagUsage
{
    public function __construct(public string $code, public int $documents)
    {
    }
}
