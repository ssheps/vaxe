<?php

declare(strict_types=1);

namespace Vaxe\Documents\Command;

use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Vaxe\Documents\Exception\TransferError;
use Vaxe\Documents\Service\DocumentTransfer;

#[AsCommand('vaxe:documents:import', 'Fill an empty knowledge base from an exported file')]
final readonly class ImportDocumentsCommand
{
    public function __construct(private DocumentTransfer $transfer)
    {
    }

    public function __invoke(SymfonyStyle $io, #[Argument('A file made by vaxe:documents:export')] string $file): int
    {
        $content = is_file($file) ? file_get_contents($file) : false;
        if ($content === false) {
            $io->error("Cannot read $file");

            return Command::FAILURE;
        }
        try {
            $counts = $this->transfer->import($content);
        } catch (TransferError $error) {
            $io->error($error->getMessage().' Nothing was changed.');

            return Command::FAILURE;
        }
        $io->success(sprintf('Imported %d documents and %d revisions', $counts['documents'], $counts['revisions']));

        return Command::SUCCESS;
    }
}
