<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'tags')]
class Tag
{
    public function __construct(
        #[ORM\Id, ORM\Column(length: 64)]
        public private(set) string $code,
        #[ORM\Column]
        public private(set) string $label,
    ) {
        if (strlen($code) > 64 || !preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/D', $code) || trim($label) === '') {
            throw new \InvalidArgumentException('Invalid tag code or label.');
        }
    }
}
