<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class CityNotes implements ApiResult
{
    /** @param list<NoteItem> $items */
    public function __construct(public array $items)
    {
    }
}
