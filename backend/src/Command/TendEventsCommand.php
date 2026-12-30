<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Events\AfterMeetings;
use App\Service\RemoveExpired;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand('vaxe:events:tend', 'Ask how finished meetings went and remove photos and records nobody needs')]
final class TendEventsCommand extends Command
{
    public function __construct(private readonly AfterMeetings $tend, private readonly RemoveExpired $clean)
    {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $done = ($this->tend)();
        $output->writeln(sprintf('Letters: %d, removed photos: %d', $done['asked'], $done['photos']));
        foreach (($this->clean)() as $what => $count) {
            $output->writeln(sprintf('Removed %s: %d', $what, $count));
        }

        return Command::SUCCESS;
    }
}
