<?php

declare(strict_types=1);

namespace Vaxe\Documents\Entity;

/** Everything an editor can change in one step. */
final readonly class DocumentContent
{
    /** @param list<Tag> $tags */
    public function __construct(
        public ?Document $parent,
        public string $slug,
        public string $title,
        public string $body,
        public string $type,
        public DocumentStatus $status,
        public int $position,
        public array $tags,
    ) {
    }
}
