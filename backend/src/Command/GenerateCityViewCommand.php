<?php

declare(strict_types=1);

namespace App\Command;

use Symfony\Component\Console\Attribute\AsCommand;

#[AsCommand('vaxe:generate:city-view', 'Queue a postcard from an approved visual brief')]
final class GenerateCityViewCommand extends GenerationCommand
{
}
