<?php

declare(strict_types=1);

namespace App\Command;

use App\Dto\Legal\LegalText;
use App\Exception\InvalidLegalText;
use App\Service\Legal\ImportLegalTexts;
use App\Service\Legal\LegalDocuments;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Files: resources/legal/<code>/<version>/{ru,en,vi}.md with the title in the first line, and about.json next to them. */
#[AsCommand('vaxe:legal:import', 'Publish new versions of the documents people accept')]
final class ImportLegalTextsCommand extends Command
{
    private const array LOCALES = ['ru', 'en', 'vi'];

    public function __construct(
        private readonly ImportLegalTexts $import,
        #[Autowire('%kernel.project_dir%/resources/legal')]
        private readonly string $directory,
    ) {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        try {
            $texts = [];
            foreach (LegalDocuments::CODES as $code) {
                foreach (glob($this->directory.'/'.$code.'/*', GLOB_ONLYDIR) ?: [] as $version) {
                    array_push($texts, ...$this->read($code, $version));
                }
            }
            $output->writeln(sprintf('Texts: %d, new: %d', count($texts), ($this->import)($texts)));
        } catch (InvalidLegalText $error) {
            $output->writeln($error->getMessage());
            $output->writeln('Nothing was imported.');

            return Command::FAILURE;
        }

        return Command::SUCCESS;
    }

    /** @return list<LegalText> */
    private function read(string $code, string $directory): array
    {
        $version = basename($directory);
        $name = $code.'/'.$version;
        $about = json_decode((string) @file_get_contents($directory.'/about.json'), true);
        $day = is_array($about) ? $about['effectiveAt'] ?? null : null;
        $approved = is_array($about) ? $about['approved'] ?? null : null;
        $date = is_string($day) ? \DateTimeImmutable::createFromFormat('!Y-m-d\TH:i:s\Z', $day) : false;
        // An impossible date comes back different.
        if (!preg_match('/^[1-9]\d{0,5}$/D', $version) || !is_bool($approved) || !$date || $date->format('Y-m-d\TH:i:s\Z') !== $day) {
            throw new InvalidLegalText($name.': expected a number and about.json with "approved" and "effectiveAt" like 2026-12-27T00:00:00Z');
        }

        return array_map(static function (string $locale) use ($directory, $name, $code, $version, $approved, $day): LegalText {
            $text = trim((string) @file_get_contents($directory.'/'.$locale.'.md'));
            if (!preg_match('/^# (\S.{0,199})\n+(\S.*)$/sDU', $text, $parts)) {
                throw new InvalidLegalText($name.'/'.$locale.'.md: expected "# Title" and a text');
            }

            return new LegalText($code, (int) $version, $locale, trim($parts[1]), $parts[2], $day, !$approved);
        }, self::LOCALES);
    }
}
