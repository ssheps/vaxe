<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\Places\PackPlaces;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

#[AsCommand('vaxe:city-places:pack', 'Turn an answer of the Overpass API into resources/city-places')]
final class PackCityPlacesCommand extends Command
{
    public function __construct(
        private readonly PackPlaces $pack,
        #[Autowire('%kernel.project_dir%/resources/city-places')]
        private readonly string $directory,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addArgument('city', InputArgument::REQUIRED, 'City slug')
            ->addArgument('file', InputArgument::REQUIRED | InputArgument::IS_ARRAY, 'JSON files of Overpass');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        /** @var string $city */
        $city = $input->getArgument('city');
        /** @var list<string> $files */
        $files = $input->getArgument('file');
        if (!preg_match('/^[a-z0-9-]{1,80}$/D', $city)) {
            throw new \InvalidArgumentException('Invalid city slug');
        }
        $elements = [];
        foreach ($files as $file) {
            $answer = json_decode((string) file_get_contents($file), true, 32, JSON_THROW_ON_ERROR);
            // Overpass answers 200 with a remark when it runs out of time.
            if (!is_array($answer) || isset($answer['remark']) || !is_array($answer['elements'] ?? null)) {
                throw new \RuntimeException($file.': not a complete answer of Overpass');
            }
            $elements = [...$elements, ...array_values($answer['elements'])];
        }
        $places = ($this->pack)($elements);
        $lines = array_map(static fn (array $place): string => json_encode($place, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $places);
        file_put_contents($this->directory.'/'.$city.'.jsonl.gz', (string) gzencode(implode("\n", $lines)."\n", 9));
        $output->writeln($city.': '.count($places));

        return $places ? Command::SUCCESS : Command::FAILURE;
    }
}
