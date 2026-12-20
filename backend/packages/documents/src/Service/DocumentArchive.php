<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Vaxe\Documents\Exception\TransferError;

interface DocumentArchive
{
    /** A consistent copy: no change can happen while it is read. */
    public function read(): DocumentDump;

    /**
     * Fills an empty database. Nothing is stored when any row is refused.
     *
     * @throws TransferError
     */
    public function fill(DocumentDump $dump): void;
}
