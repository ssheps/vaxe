<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Places\PlaceStore;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** @phpstan-import-type Packed from PlaceStore */
#[AsCommand('vaxe:city-places:import', 'Load resources/city-places: streets, houses and places for the search')]
final class ImportCityPlacesCommand extends Command
{
    public function __construct(
        private readonly PlaceStore $places,
        #[Autowire('%kernel.project_dir%/resources/city-places')]
        private readonly string $directory,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addArgument('city', InputArgument::IS_ARRAY, 'City slugs. Every file by default.');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        /** @var list<string> $cities */
        $cities = $input->getArgument('city')
            ?: array_map(static fn (string $file): string => basename($file, '.jsonl.gz'), glob($this->directory.'/*.jsonl.gz') ?: []);
        $failed = false;
        foreach ($cities as $city) {
            $count = $this->places->replace($city, $this->read($city));
            $failed = $failed || !$count;
            $output->writeln($city.': '.($count ?? 'the city is missing from the directory'));
        }

        return $failed ? Command::FAILURE : Command::SUCCESS;
    }

    /** @return iterable<Packed> */
    private function read(string $city): iterable
    {
        $path = $this->directory.'/'.$city.'.jsonl.gz';
        if (!preg_match('/^[a-z0-9-]{1,80}$/D', $city) || !is_file($path)) {
            throw new \InvalidArgumentException('No file for '.$city);
        }
        $file = gzopen($path, 'rb') ?: throw new \RuntimeException('Cannot read '.$path);
        try {
            while (($line = gzgets($file)) !== false) {
                /** @var Packed $place Only vaxe:city-places:pack writes these files. */
                $place = json_decode($line, true, 8, JSON_THROW_ON_ERROR);
                yield $place;
            }
        } finally {
            gzclose($file);
        }
    }
}
