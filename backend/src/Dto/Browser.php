<?php

declare(strict_types=1);

namespace App\Dto;

/** What the server itself has put into this browser. */
final readonly class Browser
{
    public const string SESSION = 'vaxe-session';
    public const string SIGN_IN = 'vaxe-sign-in';
    public const string DEVICE = 'vaxe-demo-device';

    public function __construct(
        #[\SensitiveParameter] public ?string $session,
        #[\SensitiveParameter] public ?string $signIn,
        #[\SensitiveParameter] public ?string $device,
    ) {
    }
}
