<?php

declare(strict_types=1);

namespace App\Dto\Events;

final readonly class Answer
{
    public function __construct(public bool $yes)
    {
    }
}
