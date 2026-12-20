<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

/** Rows of every table, exactly as stored. Only the transfer and its storage know their shape. */
final readonly class DocumentDump
{
    /**
     * @param list<array<string, mixed>> $documents
     * @param list<array<string, mixed>> $tags
     * @param list<array<string, mixed>> $revisions
     */
    public function __construct(public array $documents, public array $tags, public array $revisions)
    {
    }
}
