import { MapPin } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { Select } from "../select/select";
import type { Option } from "./locations";

/** A longer list does not fit the screen, so people type. In a shorter one the keyboard of a phone only covers it. */
const glance = 7;

export function CityPicker({
  hint,
  options,
  busy,
  choose,
}: {
  /** What the empty field says, if not the usual words. */
  hint?: string | undefined;
  options: Option[];
  busy: boolean;
  choose: (id: number) => void;
}) {
  const { t, locale } = useLanguage();
  const long = options.length > glance;
  const { compare } = new Intl.Collator(locale);
  const sorted = [...options].sort(
    (a, b) => compare(a.country, b.country) || compare(a.name, b.name),
  );
  const words = hint ?? (long ? t.place.find : t.place.choose);
  return (
    <div className="picker" aria-busy={busy}>
      <Select
        label={words}
        bare
        placeholder={words}
        {...(long && { search: t.place.none })}
        icon={<MapPin />}
        disabled={!options.length}
        options={sorted.map(({ id, name, country, slug }) => ({
          value: id,
          label: name,
          detail: country,
          also: slug,
        }))}
        value={null}
        onChange={choose}
      />
    </div>
  );
}
