<?php

declare(strict_types=1);

namespace App\Command;

use Symfony\Component\Console\Attribute\AsCommand;

#[AsCommand('vaxe:generate:articles', 'Queue editorial article drafts in the specified original language')]
final class GenerateArticlesCommand extends GenerationCommand
{
    protected const string KIND = 'articles';
}
