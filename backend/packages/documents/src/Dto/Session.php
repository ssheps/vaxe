<?php

declare(strict_types=1);

namespace Vaxe\Documents\Dto;

/** The signed value goes to an HttpOnly cookie and never to the response body. */
final readonly class Session implements DocumentResult, \JsonSerializable
{
    public function __construct(#[\SensitiveParameter] public string $cookie, public int $expiresAt)
    {
    }

    /** @return array{expiresAt: int} */
    public function jsonSerialize(): array
    {
        return ['expiresAt' => $this->expiresAt];
    }
}
