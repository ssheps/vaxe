<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'locales')]
class Locale
{
    public function __construct(
        #[ORM\Id, ORM\Column(length: 2)]
        public private(set) string $code,
        #[ORM\Column(options: ['default' => false])]
        public private(set) bool $generationEnabled = false,
    ) {
        if (!preg_match('/^[a-z]{2}$/D', $code)) {
            throw new \InvalidArgumentException('Invalid locale.');
        }
    }
}
