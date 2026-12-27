<?php

declare(strict_types=1);

namespace App\Service\Moderation;

/**
 * Stops threats, hatred towards groups of people and direct insults in Russian, English and Vietnamese.
 * These are rules, not understanding: they miss hints and new words. Reports of people stay the second line.
 * A word that has a decent meaning ("твари", "ублюдки" are films) counts only when it is said to somebody.
 */
final readonly class KindText
{
    /** Up to two words in between, within one part of a sentence. */
    private const string GAP = '(?: [\p{L}\p{N}]+){0,2} ';
    private const string YOU = '(?:ты|тебя|тебе|вы|вас|вам|их|всех)';
    /** Exact forms: "русские сериалы" may be hated, people may not. */
    private const string GROUP = '(?:евре(?:ев|ям)|русских|русским|украинц(?:ев|ам)|вьетнамц(?:ев|ам)|китайц(?:ев|ам)|корейц(?:ев|ам)'
        .'|индус(?:ов|ам)|мусульман(?:ам)?|христиан(?:ам)?|кавказц(?:ев|ам)|таджик(?:ов|ам)|узбек(?:ов|ам)|чечен(?:цев|цам)|цыган(?:ам)?'
        .'|армян(?:ам)?|грузин(?:ам)?|казах(?:ов|ам)|негр(?:ов|ам)|араб(?:ов|ам)|азиат(?:ов|ам)|ге(?:ев|ям)|лесбиянок|лесбиянкам'
        .'|трансов|женщин(?:ам)?|баб(?:ам)?|мужчин(?:ам)?|инвалид(?:ов|ам)|мигрант(?:ов|ам)|беженц(?:ев|ам)|понаехавших|понаехавшим)';
    private const string PEOPLE = '(?:евреи|русские|украинцы|вьетнамцы|китайцы|корейцы|индусы|мусульмане|христиане|кавказцы|таджики|узбеки'
        .'|чеченцы|цыгане|армяне|грузины|казахи|негры|арабы|азиаты|геи|лесбиянки|женщины|бабы|мужчины|инвалиды|мигранты|беженцы)';
    private const string ENGLISH_GROUP = '(?:jews|russians|ukrainians|vietnamese|chinese|koreans|indians|muslims|christians|arabs|asians'
        .'|blacks|black people|whites|white people|gays|lesbians|trans people|women|men|immigrants|refugees|gypsies|disabled people)';

    private const array RULES = [
        // Threats and wishes of death.
        '(?:убью|убьем|зарежу|зарежем|прирежу|застрелю|придушу|изобью|изобьем|покалечу)'.self::GAP.self::YOU,
        self::YOU.self::GAP.'(?:убью|убьем|зарежу|зарежем|прирежу|застрелю|придушу|изобью|изобьем|покалечу)',
        '(?:ты|вы|чтоб|чтобы|пусть)'.self::GAP.'(?:сдох(?:нешь|нете|нут|нет|ни|ла|ли)?|подох(?:нешь|нете|ли|ла)?)',
        '(?:сдохни|сдохните|подохни|подохните|убейся|убейтесь|выпились|выпилитесь|убей себя)',
        // Hatred towards a person or people.
        '(?:ненавижу|ненавидим)'.self::GAP.'(?:тебя|вас|'.self::GROUP.')',
        '(?:тебя|вас|'.self::GROUP.')'.self::GAP.'(?:ненавижу|ненавидим)',
        '(?:тебя|вас|'.self::GROUP.') (?:ненавижу|ненавидим)',
        '(?:ненавижу|ненавидим) (?:тебя|вас|'.self::GROUP.')',
        '(?:смерть|бей|бейте|убивать|убивайте|резать|вешать|перебить|расстрелять)(?: всех| этих)? '.self::GROUP,
        self::PEOPLE.'(?: это| все| они)*(?: не люди| нелюди| недочеловеки| твари| скот| мрази| мусор| паразиты| хуже животных| должны (?:умереть|сдохнуть))',
        self::GROUP.' (?:вход (?:запрещен|воспрещен)|не пускаем|не место)',
        '(?:жид|жиды|жидов|жидам|жидовк\p{L}+|жидовск\p{L}+|хохлы|хохлов|хохлам|чурка|чурки|чурок|чуркам|хачи|хачей|хачам|черножоп\p{L}+|узкоглаз\p{L}+|ниггер\p{L}*|русня|русню|москал(?:ь|и|ей|ям)|кацап\p{L}*|чучмек\p{L}*)',
        '(?:пид[оа]р\p{L}*|пидр\p{L}*|педик|педики|педиков)',
        '(?:зиг хайль|хайль гитлер|слава гитлеру)',
        // Insults.
        '(?:мразь|мрази|мразота|уеб(?:ок|ки|ище|ан)\p{L}*|долбоеб\p{L}*|хуесос\p{L}*|мудак\p{L}*|мудил\p{L}*|чмошник\p{L}*|гандон\p{L}*|шлюха|шлюхи|шлюх)',
        '(?:иди|идите|пошел|пошла|пошли|шел бы)(?: ты| вы| все| все)*(?: на ?хуй| нахуй| в жопу| в пизду)',
        '(?:еб|ебал|ебу)(?: я)? (?:твою|вашу) мать',
        '(?:ты|вы)(?: ,)?(?: же| все| просто| такой| такая| такие| тупая| тупой| тупые| грязная| грязный| конченая| конченый)* (?:сука|суки|тварь|твари|урод|уроды|уродина|ублюдок|ублюдки|дебил|дебилы|дебилка|дура|дурак|дураки|идиот|идиоты|идиотка|скотина|свинья|свиньи|гнида|гниды|чмо|ничтожество|кретин|даун|дауны)',

        // English.
        'i(?: will| ll| am going to| m going to| m gonna) (?:kill|stab|shoot|beat) (?:you|them all|'.self::ENGLISH_GROUP.')',
        '(?:kill yourself|kys|go die|i hope you die|you should die|you deserve to die)',
        '(?:i|we)(?: really| fucking| just| all)* hate (?:you|all '.self::ENGLISH_GROUP.'|'.self::ENGLISH_GROUP.')',
        '(?:death to|kill)(?: all)?(?: the)? '.self::ENGLISH_GROUP,
        self::ENGLISH_GROUP.' (?:are|r)(?: all| just)? (?:animals|vermin|scum|trash|subhuman|subhumans|parasites|not human|not people)',
        'no '.self::ENGLISH_GROUP.' allowed',
        '(?:nigger|niggers|nigga|niggas|faggot|faggots|kike|kikes|chinks|gooks|wetback|wetbacks|paki|pakis|tranny|trannies)',
        '(?:sieg heil|heil hitler|white power)',
        '(?:fuck you|fuck off|go fuck yourself)',
        '(?:you|u)(?: are| re| r)?(?: all| such| just| a| an| fucking| stupid| ugly| dumb| piece of)* (?:bitch|bitches|scum|retard|retards|whore|whores|slut|cunt|moron|morons|idiot|idiots|asshole|assholes|shit)',

        // Vietnamese.
        '(?:tao|tôi|bố)(?: sẽ)? (?:giết|đâm|chém) (?:mày|chúng mày|bọn mày|tụi mày|hết)',
        '(?:mày|chúng mày|bọn mày|tụi mày)(?: hãy| nên| đáng)? chết(?: đi)?',
        '(?:tao|tôi)(?: rất)? (?:ghét|căm thù) (?:mày|chúng mày|bọn mày|tụi mày|bọn \p{L}+)',
        '(?:địt mẹ|địt má|đụ mẹ|đụ má|đù má|con đĩ|đồ đĩ|thằng chó|đồ chó|con chó này|đồ óc chó|đồ khốn|thằng khốn|đồ ngu|thằng ngu|con ngu|đồ súc vật|tàu khựa|bọn khựa)',
        '(?:dit me may|du ma may|giet may|may chet di|cyka)',
    ];

    public function accepts(string $text): bool
    {
        $words = $this->words($text);

        return !preg_match('/ (?:'.implode('|', self::RULES).') /u', $words);
    }

    /** " я тебя ненавижу , пусть ты сдохнешь | ": words apart, a sentence ends with a bar. */
    private function words(string $text): string
    {
        $text = mb_strtolower((string) \Normalizer::normalize($text, \Normalizer::FORM_KC));
        $text = (string) preg_replace('/\p{Cf}+/u', '', $text);
        $text = str_replace('ё', 'е', $text);
        // "cдoхни" with Latin letters inside.
        $text = (string) preg_replace_callback(
            '/[\p{L}\p{N}@]*\p{Cyrillic}[\p{L}\p{N}@]*/u',
            static fn (array $word): string => preg_match('/[a-z0-9@]/', $word[0])
                ? strtr($word[0], ['a' => 'а', '@' => 'а', 'b' => 'в', 'c' => 'с', 'e' => 'е', 'h' => 'н', 'k' => 'к', 'm' => 'м', 'o' => 'о', 'p' => 'р', 't' => 'т', 'x' => 'х', 'y' => 'у', 'u' => 'и', '0' => 'о', '3' => 'з', '6' => 'б'])
                : $word[0],
            $text,
        );
        // "с д о х н и" and "с.д.о.х.н.и".
        $text = (string) preg_replace_callback(
            '/(?<![\p{L}\p{N}])\p{L}(?:[\s._*\-]\p{L}(?![\p{L}\p{N}])){3,}/u',
            static fn (array $word): string => (string) preg_replace('/[^\p{L}]/u', '', $word[0]),
            $text,
        );
        // "ненавииижу"
        $text = (string) preg_replace('/(\p{L})\1{2,}/u', '$1', $text);
        $text = (string) preg_replace(['/[.!?…;:\n]+/u', '/,/', '/[^\p{L}\p{N}|,]+/u'], [' | ', ' , ', ' '], $text);

        return ' '.trim($text).' ';
    }
}
