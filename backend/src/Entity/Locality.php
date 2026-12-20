<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity]
#[ORM\Table(name: 'localities')]
#[ORM\Index(name: 'localities_country', columns: ['country_code'])]
#[ORM\UniqueConstraint(name: 'localities_slug_key', columns: ['slug'])]
#[ORM\UniqueConstraint(name: 'localities_geoname_id_key', columns: ['geoname_id'])]
class Locality
{
    #[ORM\Id, ORM\GeneratedValue, ORM\Column]
    public private(set) ?int $id = null;

    public function __construct(
        #[ORM\ManyToOne, ORM\JoinColumn(name: 'country_code', referencedColumnName: 'code', nullable: false)]
        public private(set) Country $country,
        #[ORM\Column(length: 80)]
        public private(set) string $slug,
        #[ORM\Column]
        public private(set) string $nameRu,
        #[ORM\Column]
        public private(set) string $nameEn,
        #[ORM\Column(options: ['default' => false])]
        public private(set) bool $isSupported = false,
        #[ORM\Column(type: 'bigint', options: ['default' => 0])]
        public private(set) int $supportVersion = 0,
        #[ORM\Column(options: ['default' => false])]
        public private(set) bool $isListed = false,
        #[ORM\Column(length: 64, nullable: true)]
        public private(set) ?string $timeZone = null,
        #[ORM\Column(type: 'bigint', nullable: true)]
        public private(set) ?int $geonameId = null,
        #[ORM\Column(length: 3, options: ['default' => 'A00'])]
        public private(set) string $coverTemplate = 'A00',
        #[ORM\Column(length: 64, nullable: true)]
        public private(set) ?string $coverHash = null,
    ) {
        if (strlen($slug) > 80 || !preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/D', $slug) || trim($nameRu) === '' || trim($nameEn) === '') {
            throw new \InvalidArgumentException('Invalid locality slug or name.');
        }
    }

    // Retained until all consumers have migrated to the two explicit names.
    #[ORM\Column(name: 'name', nullable: true)]
    public private(set) ?string $legacyName = null;
}
