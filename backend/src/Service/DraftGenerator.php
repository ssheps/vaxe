<?php

declare(strict_types=1);

namespace App\Service;

interface DraftGenerator
{
    /** @param array<string,mixed> $work
     * @return array<string,mixed>
     */
    public function generate(array $work): array;
}
