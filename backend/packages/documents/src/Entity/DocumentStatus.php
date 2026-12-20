<?php

declare(strict_types=1);

namespace Vaxe\Documents\Entity;

enum DocumentStatus: string
{
    case Draft = 'draft';
    case Active = 'active';
    case Implemented = 'implemented';
    case Obsolete = 'obsolete';
}
