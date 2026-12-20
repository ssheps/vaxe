"use client";
import { useLanguage } from "../../i18n/language";
import { useState } from "react";
import { Plus, Info, Award, Bookmark, Compass, LayoutGrid } from "lucide-react";
import { CityHeader } from "./city-header";
import { Feed } from "./feed";
import { Panels, type Panel } from "./panels";
import { interests } from "./interests";
import { clearFilters, filterFeed, type Note } from "./model";
import { useDemo } from "./use-demo";
import type { Feed as FeedState } from "./use-notes";
import type { City } from "./locations";
export function CityPreview({
  city,
  feed,
}: {
  city: City;
  feed: FeedState & { retry: () => void };
}) {
  const { locale, t, translate } = useLanguage();
  const { notes, status, retry } = feed;
  const { demo, update, damaged, offline } = useDemo(
    city.slug === "nha-trang"
      ? "vaxe.nhatrang.preview-v1"
      : "vaxe.city." + city.id + ".v1",
  );
  const [panel, setPanel] = useState<Panel | null>(null);
  const [filters, setFilters] = useState(clearFilters);
  const { filter, onlySaved } = filters;
  const { visible, plans, q, isFiltered } = filterFeed(
    notes,
    demo,
    filters,
    locale,
  );
  function resetFilters() {
    setFilters(clearFilters);
  }
  function start(idea = "", interest = filter) {
    setPanel({ idea, interest: interest || "coffee" });
  }
  function bookmark(note: Note) {
    const saved = demo.saved.includes(note.id);
    return (
      <button
        className="bookmark circle"
        aria-label={saved ? t.unsave : t.save}
        aria-description={note.title}
        aria-pressed={saved}
        onClick={() =>
          update({
            saved: saved
              ? demo.saved.filter((id) => id !== note.id)
              : [...demo.saved, note.id],
          })
        }
      >
        <Bookmark fill={saved ? "currentColor" : "none"} />
      </button>
    );
  }
  return (
    <>
      <CityHeader
        demo={demo}
        filters={filters}
        onQuery={(query) => setFilters({ ...filters, query })}
        toggleSaved={() =>
          setFilters({ ...clearFilters, onlySaved: !onlySaved })
        }
        show={setPanel}
        start={start}
      />
      <main className="wrap">
        <nav aria-label={t.interests}>
          <button aria-pressed={!isFiltered} onClick={resetFilters}>
            <LayoutGrid />
            {t.all}
          </button>
          {interests.map(({ icon: Icon, code }) => (
            <button
              key={code}
              aria-pressed={filter === code}
              onClick={() => {
                setFilters({
                  ...clearFilters,
                  filter: code === filter ? "" : code,
                });
              }}
            >
              <Icon />
              {translate(code)}
            </button>
          ))}
        </nav>

        {damaged && <p role="status">{t.damaged}</p>}
        {offline && <p role="status">{t.offline}</p>}
        {(plans.length > 0 || onlySaved || q) && (
          <h1 className="visually-hidden">{t.city} · vaxe</h1>
        )}
        {!plans.length && !onlySaved && !q && (
          <section className="welcome">
            <div
              className="panorama"
              style={{
                backgroundImage: city.asset
                  ? "url(" + city.asset + "),url(/sketchbook.svg)"
                  : "url(/sketchbook.svg)",
              }}
            />
            <div className="intro">
              <h1>
                {demo.plans.length ? t.noTopic : t.quiet}
                <svg aria-hidden="true" viewBox="0 0 38 38">
                  <path d="m5 16 4-12M15 22 29 9M21 32l13-2" />
                </svg>
              </h1>
              <p>
                {filter
                  ? t.topic.replace("{tag}", translate(filter))
                  : t.nearby}{" "}
                {t.invite}
              </p>
              <button className="primary launch" onClick={() => start()}>
                <Plus />
                {demo.plans.length ? t.create : t.first}
              </button>
              {!demo.plans.length && (
                <button className="reward" onClick={() => setPanel("founder")}>
                  <Award /> <span>{t.reward}</span> <b>{t.points}</b>
                  <Info />
                </button>
              )}
            </div>
          </section>
        )}
        {plans.length > 0 && (
          <section className="plans">
            <h2>{t.myPlans}</h2>
            {plans.map((plan) => (
              <article key={plan.id}>
                <div>
                  <small>
                    {translate(plan.when)} · {translate(plan.tag)} · {t.demo}
                  </small>
                  <h3>{plan.title}</h3>
                </div>
                <button
                  onClick={() =>
                    update({
                      plans: demo.plans.filter((item) => item.id !== plan.id),
                    })
                  }
                >
                  {t.remove}
                </button>
              </article>
            ))}
          </section>
        )}

        <Feed
          visible={visible}
          status={status}
          retry={retry}
          onlySaved={onlySaved}
          q={q}
          isFiltered={isFiltered}
          setPanel={setPanel}
          resetFilters={resetFilters}
          bookmark={bookmark}
        />
        <footer>
          <span>vaxe · {t.city}</span>
          <button onClick={() => setPanel("location")}>
            <Compass /> {t.location}
          </button>
        </footer>
      </main>

      {panel && (
        <Panels
          panel={panel}
          demo={demo}
          update={update}
          setPanel={setPanel}
          resetFilters={resetFilters}
          start={start}
          bookmark={bookmark}
        />
      )}
    </>
  );
}
