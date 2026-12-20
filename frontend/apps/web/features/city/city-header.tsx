import { createPortal } from "react-dom";
import { createContext, useContext, type ReactNode } from "react";
import { languages, isLocale } from "../../i18n/messages";
import { useLanguage } from "../../i18n/language";
import Link from "next/link";
import { useLogoIntro } from "./use-logo-intro";
import {
  Bookmark,
  MapPin,
  ChevronDown,
  Search,
  Plus,
  UserRound,
} from "lucide-react";
import type { Demo, Filters } from "./model";

export function LanguagePicker() {
  const { t, locale, change } = useLanguage();
  return (
    <label className="language">
      <span aria-hidden="true">{locale.toUpperCase()}</span>
      <ChevronDown aria-hidden="true" />
      <select
        aria-label={t.language}
        value={locale}
        onChange={(e) => {
          const next = e.currentTarget.value;
          if (isLocale(next)) change(next);
        }}
      >
        {Object.entries(languages).map(([code, name]) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  const { t } = useLanguage();
  const { target, intro } = useLogoIntro();
  return (
    <Link className="brand" href={href} aria-label={t.home}>
      <svg viewBox="0 0 442 110" aria-hidden="true">
        <use ref={target} className="asterisk" href="/vaxe.svg#asterisk" />
        <use href="/vaxe.svg#wordmark" />
      </svg>
      <span ref={intro} className="brand-intro" aria-hidden="true">
        <span />
        <svg viewBox="5 11 88 88">
          <use href="/vaxe.svg#asterisk" />
        </svg>
      </span>
    </Link>
  );
}

export const HeaderTarget = createContext<HTMLDivElement | null>(null);
export function HeaderControls({ children }: { children: ReactNode }) {
  const target = useContext(HeaderTarget);
  return target ? createPortal(children, target) : null;
}
type Props = {
  demo: Demo;
  filters: Filters;
  onQuery: (value: string) => void;
  toggleSaved: () => void;
  show: (panel: "location" | "profile") => void;
  start: () => void;
};
export function CityHeader({
  demo,
  filters: { query, onlySaved },
  onQuery,
  toggleSaved,
  show,
  start,
}: Props) {
  const { t } = useLanguage();
  return (
    <HeaderControls>
      <button className="location" onClick={() => show("location")}>
        <MapPin />
        {t.city}{" "}
        <span>
          · {demo.radius} {t.km}
        </span>
        <ChevronDown />
      </button>
      <label className="search">
        <Search />
        <input
          type="search"
          aria-label={t.search}
          placeholder={t.placeholder}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </label>
      <LanguagePicker />
      <button
        className="saved circle"
        aria-label={t.saved}
        aria-pressed={onlySaved}
        onClick={toggleSaved}
      >
        <Bookmark fill={onlySaved ? "currentColor" : "none"} />
        {demo.saved.length > 0 && <i />}
      </button>
      <button
        className="account"
        aria-label={demo.member ? t.profile : t.login}
        onClick={() => show("profile")}
      >
        {demo.member ? <UserRound /> : t.login}
      </button>
      <button
        aria-label={t.gather}
        className="primary top"
        onClick={() => start()}
      >
        <Plus /> {t.gather}
      </button>
    </HeaderControls>
  );
}
