<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

final readonly class Problem implements DocumentResult
{
    /** @param list<string> $fields Paths of rejected input fields */
    public function __construct(public string $code, public array $fields = [])
    {
    }
}
