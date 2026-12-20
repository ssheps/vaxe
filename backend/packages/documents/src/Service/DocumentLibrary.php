<?php

declare(strict_types=1);

namespace Vaxe\Documents\Service;

use Vaxe\Documents\Dto\DocumentDetails;
use Vaxe\Documents\Dto\DocumentList;
use Vaxe\Documents\Dto\DocumentQuery;
use Vaxe\Documents\Dto\RevisionDetails;
use Vaxe\Documents\Dto\RevisionList;
use Vaxe\Documents\Dto\TagList;
use Vaxe\Documents\Exception\DocumentError;
use Vaxe\Documents\Exception\DocumentProblem;

final readonly class DocumentLibrary
{
    private const int MAX_REVISIONS = 100;
    private const int MAX_TAGS = 500;

    public function __construct(private DocumentReader $reader)
    {
    }

    public function list(DocumentQuery $query): DocumentList
    {
        return $this->reader->list($query);
    }

    /** @throws DocumentError */
    public function get(string $id): DocumentDetails
    {
        return $this->reader->get($id) ?? throw DocumentError::because(DocumentProblem::NotFound);
    }

    /** @throws DocumentError */
    public function revisions(string $id): RevisionList
    {
        return $this->reader->revisions($id, self::MAX_REVISIONS) ?? throw DocumentError::because(DocumentProblem::NotFound);
    }

    /** @throws DocumentError */
    public function revision(string $id, int $version): RevisionDetails
    {
        return $this->reader->revision($id, $version) ?? throw DocumentError::because(DocumentProblem::RevisionNotFound);
    }

    public function tags(): TagList
    {
        return $this->reader->tags(self::MAX_TAGS);
    }
}
