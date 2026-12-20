<?php

declare(strict_types=1);

namespace App\Command;

use App\Dto\GenerationRequest;
use App\Service\RequestCityGeneration;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

abstract class GenerationCommand extends Command
{
    protected const string KIND = 'city_view';

    public function __construct(private readonly RequestCityGeneration $generate)
    {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('city', null, InputOption::VALUE_REQUIRED | InputOption::VALUE_IS_ARRAY, 'Slug, English or Russian name. Repeat for a batch.')
            ->addOption('country', null, InputOption::VALUE_REQUIRED, 'ISO alpha-2')
            ->addOption('dry-run', null, InputOption::VALUE_NONE, 'Validate without writes')
            ->addOption('wait', null, InputOption::VALUE_NONE, 'Wait up to 900 seconds for drafts')
            ->addOption('json', null, InputOption::VALUE_NONE, 'Machine-readable result');
        if (static::KIND === 'articles') {
            $this->addOption('count', null, InputOption::VALUE_REQUIRED, 'Articles per city, 1 to 3')
                ->addOption('locale', null, InputOption::VALUE_REQUIRED | InputOption::VALUE_IS_ARRAY, 'Language of the original');
        }
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $text = static::KIND === 'articles';
        $wait = $input->getOption('wait');
        $dry = $input->getOption('dry-run');
        $country = $input->getOption('country');
        $count = $text ? $input->getOption('count') : '1';
        $languages = $text ? $input->getOption('locale') : [];
        $locale = count($languages) === 1 ? $languages[0] : null;
        $report = ['kind' => static::KIND, 'locale' => $locale, 'batchId' => null, 'cities' => [], 'errors' => []];
        try {
            if (!in_array($count, ['1', '2', '3'], true) || ($wait && $dry)) {
                throw new \InvalidArgumentException('invalid_arguments');
            }
            $report = ($this->generate)(new GenerationRequest(
                static::KIND, $input->getOption('city'), $country === null ? null : strtoupper($country),
                $locale, (int) $count, $dry,
            ));
            if ($wait) {
                $deadline = hrtime(true) + 900_000_000_000;
                while (true) {
                    $report = $this->generate->progress($report);
                    if ($report['status'] !== 'waiting') {
                        break;
                    }
                    if (hrtime(true) >= $deadline) {
                        $report['status'] = 'timeout';
                        break;
                    }
                    sleep(2);
                }
            }
            $exit = match ($report['status']) {
                'partial', 'blocked' => 3,
                'timeout','failed' => 1,
                default => Command::SUCCESS,
            };
        } catch (\InvalidArgumentException | \DomainException $e) {
            $report['status'] = 'blocked';
            $report['errors'][] = ['code' => $e->getMessage(), 'argument' => null];
            $exit = $e instanceof \DomainException ? 3 : Command::INVALID;
        } catch (\Throwable) {
            $report['status'] = 'failed';
            $report['errors'][] = ['code' => 'generation_unavailable', 'argument' => null];
            $exit = Command::FAILURE;
        }
        if ($input->getOption('json')) {
            $output->writeln(json_encode($report, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), OutputInterface::OUTPUT_RAW);
        } else {
            $output->writeln(implode(' ', array_filter([$report['status'], $report['batchId'], $locale])));
            foreach ($report['errors'] as $error) {
                $output->writeln($error['code']);
            }
            foreach ($report['cities'] as $city) {
                foreach ($city['slots'] as $row) {
                    $output->writeln(implode("\t", [$city['slug'], $row['slot'], $row['status'], $row['jobId'], $row['reason']]));
                }
            }
        }

        return $exit;
    }
}
