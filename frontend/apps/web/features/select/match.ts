export type Option<T extends string | number = string> = {
  value: T;
  label: string;
  /** What tells apart options with close names: the country of a city. */
  detail?: string;
  /** Another spelling that people may type, never shown. */
  also?: string;
  /** The language of the label, if it differs from the page. */
  lang?: string;
};

/** People skip accents, "ё" and hyphens when they type. */
function plain(text: string) {
  return text
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** "Da Nang" is also typed as "danang". */
function spellings(label: string, also: string) {
  return [plain(label), plain(also)].flatMap((name) => [
    name,
    name.replaceAll(" ", ""),
  ]);
}

/** Lower is closer. */
function distance(
  { label, detail = "", also = "" }: Option<string | number>,
  typed: string,
) {
  const names = spellings(label, also);
  if (names.some((name) => name.startsWith(typed))) return 0;
  const words = " " + names.join(" ") + " " + plain(detail);
  if (names.some((name) => name.includes(" " + typed))) return 1;
  return typed.split(" ").every((word) => words.includes(" " + word)) ? 2 : 3;
}

/** Only the options with every typed word, the closest first. */
export function match<O extends Option<string | number>>(
  options: O[],
  query: string,
) {
  const typed = plain(query);
  if (!typed) return options;
  return options
    .filter(({ label, detail = "", also = "" }) => {
      const text = [...spellings(label, also), plain(detail)].join(" ");
      return typed.split(" ").every((word) => text.includes(word));
    })
    .map((option) => ({ option, far: distance(option, typed) }))
    .sort((a, b) => a.far - b.far)
    .map(({ option }) => option);
}

/** The next option that starts with the typed letters, as in a native list. */
export function jump(
  options: Option<string | number>[],
  letters: string,
  from: number,
) {
  const typed = plain(letters);
  if (!typed) return -1;
  // The same letter again goes on to the next option, a longer word stays.
  const start = typed.length > 1 ? from : from + 1;
  for (let i = 0; i < options.length; i++) {
    const at = (Math.max(start, 0) + i) % options.length;
    const option = options[at];
    if (option && plain(option.label).startsWith(typed)) return at;
  }
  return -1;
}
