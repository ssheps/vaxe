<?php

declare(strict_types=1);

namespace App\Service\Places;

/** "Đường Nguyễn Văn Linh" and "nguyen van linh" are the same words: visitors do not type Vietnamese marks. */
final readonly class PlaceText
{
    /** Words people add to an address. OpenStreetMap does not have them. */
    private const array NOISE = ['улица', 'ул', 'дом', 'street', 'st', 'str', 'road'];

    public static function plain(string $text): string
    {
        $text = (string) preg_replace('/\p{Mn}+/u', '', (string) \Normalizer::normalize($text, \Normalizer::FORM_D));
        $text = str_replace('đ', 'd', mb_strtolower($text));

        return trim((string) preg_replace('~[^\p{L}\p{N}/]+~u', ' ', $text));
    }

    /** @return list<string> up to eight different words */
    public static function words(string $text): array
    {
        // What follows a comma is a district or the city itself.
        $address = self::plain(explode(',', $text)[0]) ?: self::plain($text);
        $address = (string) preg_replace('~(?:^| )(?:so|д)(?= k?\d)~u', '', $address);
        $words = array_filter(explode(' ', $address), static fn (string $word): bool => trim($word, '/') !== '' && !in_array($word, self::NOISE, true));

        return array_slice(array_values(array_unique($words)), 0, 8);
    }

    public static function isNumber(string $word): bool
    {
        return preg_match('~^k?\d{1,5}[a-z]?(?:/\d+[a-z]?)*$~D', $word) === 1;
    }

    public static function street(string $name): string
    {
        // "Đường 2B" without its first word is not a name.
        return (string) preg_replace('/^(?:Đường|Phố)\s+(?=\p{L}{2})/iu', '', trim($name));
    }
}
