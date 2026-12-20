<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

/** Markdown for readers that pay for every word, such as AI agents. */
final readonly class TextPage
{
    public function __construct(public string $text)
    {
    }
}
