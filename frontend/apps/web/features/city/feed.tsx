import { useLanguage } from "../../i18n/language";
import { Activity, Bookmark, ArrowUpRight, X, Info } from "lucide-react";
import type { ReactNode } from "react";
import type { Note } from "./model";
type Props = {
  visible: Note[];
  onlySaved: boolean;
  q: string;
  isFiltered: boolean;
  status: "loading" | "error" | "ready";
  retry: () => void;
  resetFilters: () => void;
  setPanel: (panel: Note | "pulse") => void;
  bookmark: (note: Note) => ReactNode;
};
export function Feed({
  visible,
  onlySaved,
  q,
  isFiltered,
  status,
  retry,
  resetFilters,
  setPanel,
  bookmark,
}: Props) {
  const { t, translate } = useLanguage();
  return (
    <section className="pulse">
      <div className="section-title">
        <h2>
          {onlySaved ? <Bookmark /> : <Activity />}
          {onlySaved ? t.saved : q ? t.results : t.pulse}
        </h2>
        {isFiltered ? (
          <button onClick={resetFilters}>
            {t.reset} <X />
          </button>
        ) : (
          <button onClick={() => setPanel("pulse")}>
            {t.byVaxe} <Info />
          </button>
        )}
      </div>
      <div className="cards">
        {visible.map((n) => (
          <article key={n.id} className={"card " + n.illustration}>
            <button className="story" onClick={() => setPanel(n)}>
              <span className="hashtag">
                #{translate(n.tags[0]).toLowerCase()}
              </span>
              <span lang={n.locale} className="story-title">
                {n.title}
              </span>
              <span className="art" aria-hidden="true" />
              <span className="read">
                {t.read} <ArrowUpRight />
              </span>
            </button>
            {bookmark(n)}
          </article>
        ))}
      </div>
      {status === "loading" && <p role="status">{t.loading}</p>}
      {status === "error" && (
        <div className="empty" role="alert">
          <p>{t.error}</p>
          <button className="soft" onClick={retry}>
            {t.retry}
          </button>
        </div>
      )}
      {status === "ready" && !visible.length && (
        <div className="empty" role="status">
          <p>{onlySaved && !q ? t.emptySaved : t.empty}</p>
          {isFiltered && (
            <button className="soft" onClick={resetFilters}>
              {t.allNotes}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
