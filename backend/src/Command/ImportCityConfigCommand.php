<?php

declare(strict_types=1);

namespace App\Command;

use App\Exception\InvalidCityConfig;
use App\Service\BuildCityConfig;
use App\Service\ImportCityConfig;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

#[AsCommand('vaxe:city-config:import', 'Check resources/city-configs and publish it city by city')]
final class ImportCityConfigCommand extends Command
{
    public function __construct(
        private readonly BuildCityConfig $build,
        private readonly ImportCityConfig $import,
        #[Autowire('%kernel.project_dir%/resources/city-configs')]
        private readonly string $directory,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addArgument('city', InputArgument::IS_ARRAY, 'City slugs. Every file by default.')
            ->addOption('dry-run', null, InputOption::VALUE_NONE, 'Check the files without writes');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        /** @var list<string> $cities */
        $cities = $input->getArgument('city') ?: array_values(array_diff(
            array_map(static fn (string $file): string => basename($file, '.json'), glob($this->directory.'/*.json') ?: []),
            ['common'],
        ));
        $ready = [];
        $failed = false;
        foreach ($cities as $city) {
            try {
                $ready[$city] = ($this->build)($this->read('common'), $this->read($city));
            } catch (InvalidCityConfig $error) {
                $failed = true;
                $output->writeln($city.': '.$error->getMessage());
            }
        }
        // One broken file stops the whole import, so the cities never run on different commons.
        if ($failed || !$ready) {
            $output->writeln('Nothing was imported.');

            return Command::FAILURE;
        }
        if ($input->getOption('dry-run')) {
            $output->writeln('Valid: '.implode(', ', array_keys($ready)));

            return Command::SUCCESS;
        }
        foreach ($ready as $city => $config) {
            try {
                $done = ($this->import)($city, $config);
            } catch (InvalidCityConfig $error) {
                $failed = true;
                $output->writeln($city.': '.$error->getMessage());
                continue;
            }
            $output->writeln($city.': version '.$done['version']);
            if (!$done['cacheCleared']) {
                $failed = true;
                $output->writeln($city.': the cache was not cleared, guests see the old config for up to 10 minutes');
            }
        }

        return $failed ? Command::FAILURE : Command::SUCCESS;
    }

    /** @return array<array-key, mixed> */
    private function read(string $name): array
    {
        if (!preg_match('/^[a-z0-9-]{1,80}$/D', $name) || !is_file($this->directory.'/'.$name.'.json')) {
            throw new InvalidCityConfig('no file '.$name.'.json');
        }
        try {
            $data = json_decode((string) file_get_contents($this->directory.'/'.$name.'.json'), true, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException $error) {
            throw new InvalidCityConfig($name.'.json: '.$error->getMessage());
        }

        return is_array($data) ? $data : throw new InvalidCityConfig($name.'.json: expected an object');
    }
}
