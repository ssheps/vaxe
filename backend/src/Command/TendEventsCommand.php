<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Events\AfterMeetings;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand('vaxe:events:tend', 'Ask how finished meetings went and remove photos nobody needs')]
final class TendEventsCommand extends Command
{
    public function __construct(private readonly AfterMeetings $tend)
    {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $done = ($this->tend)();
        $output->writeln(sprintf('Letters: %d, removed photos: %d', $done['asked'], $done['photos']));

        return Command::SUCCESS;
    }
}
