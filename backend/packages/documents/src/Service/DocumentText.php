<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Symfony\Component\Uid\Uuid;
use Vaxe\Documents\Dto\DocumentQuery;
use Vaxe\Documents\Dto\DocumentSummary;
use Vaxe\Documents\Dto\SearchHit;
use Vaxe\Documents\Dto\TextPage;
use Vaxe\Documents\Entity\DocumentStatus;
use Vaxe\Documents\Exception\DocumentError;
use Vaxe\Documents\Exception\DocumentProblem;

/** Compact reading: an outline or a search first, then only the documents that are needed. */
final readonly class DocumentText
{
    private const int MAX_HITS = 8;

    public function __construct(private DocumentReader $reader)
    {
    }

    /** An empty query gives the whole outline. */
    public function find(string $query): TextPage
    {
        return trim($query) === '' ? $this->outline() : $this->search(trim($query));
    }

    /**
     * @param string $address slug, or ID as in links between documents
     *
     * @throws DocumentError
     */
    public function read(string $address): TextPage
    {
        $document = (Uuid::isValid($address) ? $this->reader->get($address) : null)
            ?? $this->reader->getBySlug($address)
            ?? throw DocumentError::because(DocumentProblem::NotFound);
        $note = $document->archivedAt ? 'в архиве, следовать нельзя' : match ($document->status) {
            DocumentStatus::Draft => 'черновик, в коде этого нет',
            DocumentStatus::Active => 'действует',
            DocumentStatus::Implemented => 'реализовано',
            DocumentStatus::Obsolete => 'устарело, следовать нельзя',
        };

        return new TextPage(sprintf(
            "# %s\n\n%s · %s · версия %d от %s\n\n%s\n",
            $document->title,
            $document->slug,
            $note,
            $document->version,
            substr($document->updatedAt, 0, 10),
            $this->shortLinks(trim($document->body)),
        ));
    }

    /** "?id=<ID>" works in a browser. A slug says more, costs less and can be read in the same way. */
    private function shortLinks(string $body): string
    {
        $slugs = array_column($this->reader->list(new DocumentQuery())->items, 'slug', 'id');

        return (string) preg_replace_callback(
            '/\]\(\?id=([0-9a-f-]{36})\)/',
            static fn (array $link): string => isset($slugs[$link[1]]) ? "]({$slugs[$link[1]]})" : $link[0],
            $body,
        );
    }

    private function outline(): TextPage
    {
        $list = $this->reader->list(new DocumentQuery());
        $known = array_fill_keys(array_column($list->items, 'id'), true);
        $children = [];
        foreach ($list->items as $item) {
            $parent = $item->parentId ?? '';
            $children[isset($known[$parent]) ? $parent : ''][] = $item;
        }
        $rest = $list->total - count($list->items);

        return new TextPage($this->branch($children, '', '').($rest > 0 ? "Ещё документов: $rest. Найдите их поиском.\n" : ''));
    }

    /** @param array<string, list<DocumentSummary>> $children */
    private function branch(array $children, string $parent, string $indent): string
    {
        $text = '';
        foreach ($children[$parent] ?? [] as $item) {
            $text .= $indent.'- '.$this->line($item).$this->branch($children, $item->id, $indent.'  ');
        }

        return $text;
    }

    private function search(string $query): TextPage
    {
        $text = '';
        foreach ($this->reader->search($query, self::MAX_HITS) as $hit) {
            $excerpt = trim((string) preg_replace('/\s+/u', ' ', $hit->excerpt));
            $text .= '- '.$this->line($hit).($excerpt === '' ? '' : "  $excerpt\n");
        }

        return new TextPage($text === '' ? "Ничего не найдено. Возьмите меньше слов или откройте оглавление.\n" : $text);
    }

    private function line(DocumentSummary|SearchHit $item): string
    {
        $mark = match ($item->status) {
            DocumentStatus::Draft => ' [черновик]',
            DocumentStatus::Obsolete => ' [устарело]',
            default => '',
        };

        return "$item->slug: $item->title$mark\n";
    }
}
