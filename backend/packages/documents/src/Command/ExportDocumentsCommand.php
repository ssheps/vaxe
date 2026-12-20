<?php

declare(strict_types=1);

namespace Vaxe\Documents\Command;

use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Vaxe\Documents\Service\DocumentTransfer;

#[AsCommand('vaxe:documents:export', 'Save the whole knowledge base with its history to a new file')]
final readonly class ExportDocumentsCommand
{
    public function __construct(private DocumentTransfer $transfer)
    {
    }

    public function __invoke(SymfonyStyle $io, #[Argument('A file that does not exist yet')] string $file): int
    {
        $content = $this->transfer->export();
        // "x" never overwrites an earlier copy. Documents may be private, so only the owner can read them.
        $mask = umask(0077);
        $handle = @fopen($file, 'x');
        umask($mask);
        if (!$handle) {
            $io->error("Cannot create $file. It must not exist, and its directory must be writable.");

            return Command::FAILURE;
        }
        $written = fwrite($handle, $content);
        if ($written !== strlen($content) || !fflush($handle) || !fclose($handle)) {
            $io->error("$file is incomplete. Check the free space.");

            return Command::FAILURE;
        }
        $io->success("Saved to $file");

        return Command::SUCCESS;
    }
}
