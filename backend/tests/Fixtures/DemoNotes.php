<?php

declare(strict_types=1);

namespace App\Tests\Fixtures;

use App\Entity\Locale;
use App\Entity\Locality;
use App\Entity\Note;
use App\Entity\NoteTranslation;
use App\Entity\Tag;
use Doctrine\ORM\EntityManagerInterface;

/** Three notes for the tests. A real city starts empty. */
final class DemoNotes
{
    public function load(EntityManagerInterface $manager): void
    {
        $ru = $manager->getReference(Locale::class, 'ru') ?? throw new \LogicException('Missing locale');
        $city = $manager->getRepository(Locality::class)->findOneBy(['slug' => 'nha-trang']) ?? throw new \LogicException('Missing city');
        $tags = [];
        foreach ($manager->getRepository(Tag::class)->findAll() as $tag) {
            $tags[$tag->code] = $tag;
        }
        if (!$manager->find(Note::class, 'coffee')) {
            $manager->persist(new Note(
                id: 'coffee',
                locality: $city,
                originalLocale: $ru,
                position: 1,
                illustration: 'coffee',
                title: 'Кофе, лёд и много сгущёнки',
                idea: 'Знакомимся за вьетнамским кофе',
                paragraphs: [
                    'Если твой обычный заказ — «мне просто чёрный», во Вьетнаме есть повод свернуть с привычного маршрута. Попробуй cà phê sữa đá. На дне стакана прячется сгущёнка, сверху — крепкий кофе и лёд.',
                    'В первый раз можно устроить маленький эксперимент. Сделай глоток, перемешай всё длинной ложкой и попробуй ещё раз. Будто заказал два разных напитка.',
                    'А где ты бы взял второй стакан?',
                ],
                tags: [$tags['coffee'], $tags['food']],
            ));
        }

        if (!$manager->find(Note::class, 'ping')) {
            $manager->persist(new Note(
                id: 'ping',
                locality: $city,
                originalLocale: $ru,
                position: 2,
                illustration: 'ping',
                title: 'Пинг‑понг у моря. Кто за?',
                idea: 'Ищем стол и играем в пинг-понг',
                paragraphs: [
                    'Две ракетки в чемодане занимают меньше места, чем запасные кеды. С поиском стола и соперника обычно чуть сложнее.',
                    'Предлагаем такой план. Один приносит ракетки, второй берёт запас мячиков, третий знает, где есть стол. После каждой партии до одиннадцати меняемся местами.',
                    'Если мяч унесёт морским ветром, засчитываем очко морю.',
                ],
                tags: [$tags['sport']],
            ));
        }

        if (!$manager->find(Note::class, 'scooter')) {
            $manager->persist(new Note(
                id: 'scooter',
                locality: $city,
                originalLocale: $ru,
                position: 3,
                illustration: 'scooter',
                title: 'Один день без байка',
                idea: 'Прогулка по набережной без байков',
                paragraphs: [
                    'Дай байку выходной. Начни у городской площади и иди вдоль моря на север. Без цели пройти десять тысяч шагов и без списка мест, которые обязательно нужно увидеть.',
                    'Договоритесь, что каждый выбирает по одной остановке. Это может быть тележка с фруктами, тень под деревом или просто место, где хорошо слышно волны.',
                    'На обратном пути поменяйтесь ролями. Теперь маршрут выбирает тот, кто всю дорогу фотографировал.',
                ],
                tags: [$tags['walks'], $tags['beach']],
            ));
        }

        $manager->flush();
        foreach (EditorialTranslations::NOTES as $id => $versions) {
            $note = $manager->find(Note::class, $id);
            if (!$note || $note->locality !== $city) {
                throw new \LogicException('Unexpected demo note.');
            }
            foreach ($versions as $locale => [$title, $idea, $paragraphs]) {
                if (!$manager->find(NoteTranslation::class, ['note' => $note, 'locale' => $locale])) {
                    $manager->persist(new NoteTranslation($note, $manager->getReference(Locale::class, $locale) ?? throw new \LogicException('Missing locale'), $title, $idea, $paragraphs));
                }
            }
        }
        $manager->flush();
    }
}
