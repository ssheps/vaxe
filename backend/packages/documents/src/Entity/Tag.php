<?php

declare(strict_types=1);

namespace Vaxe\Documents\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'tags')]
class Tag
{
    public function __construct(
        #[ORM\Id, ORM\Column(length: 40)]
        public readonly string $code,
    ) {
    }
}
