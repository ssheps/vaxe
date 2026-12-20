<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'countries')]
class Country
{
    public function __construct(
        #[ORM\Id, ORM\Column(length: 2)]
        public private(set) string $code,
        #[ORM\Column]
        public private(set) string $nameRu,
        #[ORM\Column]
        public private(set) string $nameEn,
        #[ORM\Column(options: ['default' => false])]
        public private(set) bool $isSupported = false,
        #[ORM\Column(type: 'bigint', options: ['default' => 0])]
        public private(set) int $supportVersion = 0,
    ) {
        if (!preg_match('/^[A-Z]{2}$/D', $code) || trim($nameRu) === '' || trim($nameEn) === '') {
            throw new \InvalidArgumentException('Expected a two-letter country code and a name.');
        }
    }

    // Retained until all consumers have migrated to the two explicit names.
    #[ORM\Column(name: 'name', nullable: true)]
    public private(set) ?string $legacyName = null;
}
