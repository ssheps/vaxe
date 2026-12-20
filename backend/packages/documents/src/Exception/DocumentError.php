<?php

declare(strict_types=1);

namespace Vaxe\Documents\Exception;

/** A refusal the caller can act on. The HTTP layer decides how to present it. */
final class DocumentError extends \RuntimeException
{
    private function __construct(public readonly DocumentProblem $problem)
    {
        parent::__construct($problem->value);
    }

    public static function because(DocumentProblem $problem): self
    {
        return new self($problem);
    }
}
