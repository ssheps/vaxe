<?php

declare(strict_types=1);

namespace App\Service;

interface UnitOfWork
{
    /**
     * Everything inside is saved together or not at all.
     *
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    public function run(\Closure $work): mixed;
}
