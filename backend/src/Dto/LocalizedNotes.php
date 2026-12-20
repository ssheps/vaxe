<?php

declare(strict_types=1);

namespace App\Dto;

final readonly class LocalizedNotes implements ApiResult
{
    /** @param list<LocalizedNoteItem> $items */
    public function __construct(public array $items)
    {
    }
}
