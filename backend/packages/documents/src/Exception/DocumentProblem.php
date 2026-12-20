<?php

declare(strict_types=1);

namespace Vaxe\Documents\Exception;

enum DocumentProblem: string
{
    case NotFound = 'document_not_found';
    case RevisionNotFound = 'revision_not_found';
    case ParentUnavailable = 'parent_unavailable';
    case Cycle = 'document_cycle';
    case SlugTaken = 'slug_taken';
    case VersionConflict = 'version_conflict';
    case Archived = 'document_archived';
    case NotArchived = 'document_not_archived';
    case HasChildren = 'document_has_children';
}
