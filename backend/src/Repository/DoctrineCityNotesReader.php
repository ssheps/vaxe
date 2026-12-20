<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Locality;
use App\Entity\Note;
use App\Entity\NoteTranslation;
use App\Service\CityNotesReader;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\Pagination\OffsetPaginator;
use Doctrine\ORM\Tools\Pagination\Window;

final readonly class DoctrineCityNotesReader implements CityNotesReader
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    public function findByCity(string $slug, int $limit, bool $requireRussian = false): ?array
    {
        $city = $this->em->createQueryBuilder()
            ->select('l')->from(Locality::class, 'l')->join('l.country', 'c')
            ->where('l.slug = :slug AND l.isSupported = true AND l.isListed = true AND c.isSupported = true')
            ->setParameter('slug', $slug)->getQuery()->getOneOrNullResult();
        if ($city === null) {
            return null;
        }

        $query = $this->em->createQueryBuilder()
            ->select('n', 'link', 'tag')
            ->from(Note::class, 'n')
            ->leftJoin('n.tagLinks', 'link')
            ->leftJoin('link.tag', 'tag')
            ->where('n.locality = :city')
            ->andWhere('n.validUntil IS NULL OR n.validUntil > CURRENT_TIMESTAMP()')
            ->setParameter('city', $city)
            ->orderBy('n.position')
            ->addOrderBy('n.id');

        if ($requireRussian) {
            $query->leftJoin(NoteTranslation::class, 'tr', 'WITH', "tr.note = n AND IDENTITY(tr.locale) = 'ru'")
                ->andWhere("IDENTITY(n.originalLocale) = 'ru' OR IDENTITY(tr.note) IS NOT NULL");
        }

        // Limit root notes, never rows of the joined tag collection.
        /** @var OffsetPaginator<Note> $paginator */
        $paginator = new OffsetPaginator();

        return array_values($paginator->paginate($query, new Window(0, $limit))->getItems());
    }

    /**
     * @param non-empty-list<Note> $notes
     * @return array<string, NoteTranslation>
     */
    public function translations(array $notes, string $locale): array
    {
        $rows = $this->em->getRepository(NoteTranslation::class)->findBy([
            'note' => $notes,
            'locale' => $locale,
        ]);
        $translations = [];
        foreach ($rows as $row) {
            $translations[$row->note->id] = $row;
        }

        return $translations;
    }
}
