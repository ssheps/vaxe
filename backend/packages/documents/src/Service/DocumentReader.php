<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\DocumentList;
use Vaxe\Documents\Dto\DocumentQuery;
use Vaxe\Documents\Dto\RevisionDetails;
use Vaxe\Documents\Dto\RevisionList;
use Vaxe\Documents\Dto\SearchHit;
use Vaxe\Documents\Dto\TagList;

interface DocumentReader
{
    public function list(DocumentQuery $query): DocumentList;

    /** Null means there is no such document. Archived documents are returned. */
    public function get(string $id): ?DocumentDetails;

    /** The same as get, by the short address. */
    public function getBySlug(string $slug): ?DocumentDetails;

    /**
     * Documents with the exact text or at least half of the words in any grammatical form, title words count twice. Best first, obsolete last.
     *
     * @return list<SearchHit>
     */
    public function search(string $query, int $limit): array;

    /** Null means there is no such document. Newest first, without bodies. */
    public function revisions(string $id, int $limit): ?RevisionList;

    public function revision(string $id, int $version): ?RevisionDetails;

    /** Tags used by active documents. */
    public function tags(int $limit): TagList;
}
