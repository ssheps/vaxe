<?php

declare(strict_types=1);

namespace App\Service\Demo;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Invented people and letters on the screen. Never available in production, whatever the variable says. */
final readonly class DemoMode
{
    public function __construct(
        #[Autowire(env: 'bool:VAXE_DEMO')] private bool $on,
        #[Autowire('%kernel.environment%')] private string $environment,
    ) {
    }

    public function enabled(): bool
    {
        return $this->on && $this->environment !== 'prod';
    }
}
