<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Vaxe\Documents\Exception\TransferError;

/** Moves a whole knowledge base between databases with IDs, versions and history intact. */
final readonly class DocumentTransfer
{
    private const string FORMAT = 'vaxe-documents/1';

    public function __construct(private DocumentArchive $archive)
    {
    }

    public function export(): string
    {
        $dump = $this->archive->read();

        return json_encode(
            [
                'format' => self::FORMAT,
                'counts' => $this->counts($dump),
                'documents' => $dump->documents,
                'tags' => $dump->tags,
                'revisions' => $dump->revisions,
            ],
            JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT,
        )."\n";
    }

    /**
     * @return array{documents: int, tags: int, revisions: int}
     * @throws TransferError
     */
    public function import(string $json): array
    {
        try {
            $data = json_decode($json, true, 16, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new TransferError('The file is not valid JSON.');
        }
        if (!is_array($data) || ($data['format'] ?? null) !== self::FORMAT) {
            throw new TransferError('Expected a file in the '.self::FORMAT.' format.');
        }
        $dump = new DocumentDump($this->rows($data, 'documents'), $this->rows($data, 'tags'), $this->rows($data, 'revisions'));
        $counts = $this->counts($dump);
        if (($data['counts'] ?? null) !== $counts) {
            throw new TransferError('The file is incomplete: its row counts do not match.');
        }
        $this->archive->fill($dump);

        return $counts;
    }

    /** @return array{documents: int, tags: int, revisions: int} */
    private function counts(DocumentDump $dump): array
    {
        return ['documents' => count($dump->documents), 'tags' => count($dump->tags), 'revisions' => count($dump->revisions)];
    }

    /**
     * @param array<array-key, mixed> $data
     * @return list<array<string, mixed>>
     */
    private function rows(array $data, string $name): array
    {
        $rows = $data[$name] ?? null;
        if (!is_array($rows) || !array_is_list($rows)) {
            throw new TransferError("The file has no list of $name.");
        }
        $result = [];
        foreach ($rows as $row) {
            if (!is_array($row)) {
                throw new TransferError("The file has a broken row in $name.");
            }
            $fields = [];
            foreach ($row as $field => $value) {
                $fields[(string) $field] = $value;
            }
            $result[] = $fields;
        }

        return $result;
    }
}
