<?php

declare(strict_types=1);

namespace App\Dto\Auth;

use App\Dto\ApiResult;

final readonly class Me implements ApiResult
{
    /**
     * @param array{name: string|null, email: string, experienced: bool, busyWith: string|null}|null $account
     * busyWith is the event a newcomer has to finish before the next one
     * @param list<array{code: string, version: int}> $mustAccept documents without which the person can only read
     * @param list<string> $providers empty while the server has no way to let people in
     */
    public function __construct(public ?array $account, public array $mustAccept, public array $providers, public bool $demo)
    {
    }
}
