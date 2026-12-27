"use client";
import "./events.css";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { useLocalState } from "../use-local-state";
import { emptyConfig, ideasFor, type Template } from "../city/city-config";
import { firstDay, usualTime } from "../city/event-model";
import { IdeaButton, IdeaRail } from "../city/idea-rail";
import type { City } from "../city/locations";
import type { Phase } from "../city/sun-model";
import { useCityConfig } from "../city/use-city-config";
import { loadCity } from "./api";
import { CreateEvent, DraftCard } from "./create-event";
import { EventDialog, StepTitle } from "./dialog";
import {
  draftKey,
  forgetWish,
  newDraft,
  noDraft,
  parseDraft,
  peekWish,
  type Draft,
} from "./draft";
import { CardButton } from "./event-card";
import { EventPost } from "./event-post";
import { earliest, type CityEvents } from "./model";
import { picturesFor } from "./pictures";
import { useMe } from "./use-me";
import { useNow, type Now } from "./use-now";

/** Up to this number the events live in the scene of the city, then they get a feed. */
const inScene = 3;

function useEvents(slug: string) {
  const { locale } = useLanguage();
  const { me } = useMe();
  const [found, show] = useState<CityEvents | null>(null);
  const [failed, fail] = useState(false);
  const load = useCallback(async () => {
    try {
      show(await loadCity(locale, slug));
      fail(false);
    } catch {
      fail(true);
    }
  }, [locale, slug]);
  const email = me?.account?.email;
  useEffect(() => {
    let gone = false;
    const look = () => {
      if (!gone && !document.hidden) void load();
    };
    void Promise.resolve().then(look);
    const timer = setInterval(look, 20000);
    document.addEventListener("visibilitychange", look);
    return () => {
      gone = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
    // Another person has other events of their own.
  }, [load, email]);
  return { found, failed, load };
}

type Stage = {
  city: City;
  config: ReturnType<typeof useCityConfig>;
  events: ReturnType<typeof useEvents>;
  now: Now | null;
  draft: Draft | null;
  open: (id: string) => void;
  create: (template: Template | null) => void;
  resume: () => void;
  drop: () => void;
};
const StageContext = createContext<Stage | null>(null);
function useStage() {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("Missing EventsProvider");
  return stage;
}

type Making = { draft: Draft; signed: boolean };

/** Everything about events of one city: the list, the open post and the constructor. */
export function EventsProvider({
  city,
  unavailable,
  leaving,
  children,
}: {
  city: City;
  unavailable: () => void;
  /** The page is about to be left for a sign-in and must find the city again. */
  leaving: () => void;
  children: ReactNode;
}) {
  const { t, locale } = useLanguage();
  const { me } = useMe();
  const config = useCityConfig(locale, city.slug, unavailable);
  const events = useEvents(city.slug);
  const now = useNow(city.timeZone);
  const {
    value: stored,
    save,
    damaged,
  } = useLocalState(draftKey, noDraft, parseDraft);
  const draft = damaged || stored?.slug !== city.slug ? null : stored;
  const [making, make] = useState<Making | null>(null);
  const [busyWith, stop] = useState<string | null>(null);
  const opened = useSearchParams().get("event");
  const pushed = useRef(false);

  function open(id: string) {
    make(null);
    stop(null);
    const url = "/?event=" + id;
    if (opened) window.history.replaceState(null, "", url);
    else {
      window.history.pushState(null, "", url);
      pushed.current = true;
    }
  }
  function close() {
    if (pushed.current) window.history.back();
    else window.history.replaceState(null, "", "/");
    pushed.current = false;
  }
  function begin(next: Making) {
    const first = me?.account?.busyWith;
    if (first) return stop(first);
    // A draft can wait longer than its day does.
    const { draft } = next;
    const late = !!now && earliest(now, draft.date, 0) > 1439;
    make(
      late ? { ...next, draft: { ...draft, date: firstDay(now.date) } } : next,
    );
  }
  function create(template: Template | null) {
    if (!now) return;
    const kind = template?.code ?? "own";
    begin({
      signed: false,
      draft: newDraft({
        slug: city.slug,
        kind,
        title: template?.title ?? "",
        date: firstDay(now.date),
        at: usualTime(template?.time ?? "18:00", city.sun),
        picture: picturesFor(kind)[0] ?? "day",
      }),
    });
  }
  const known = me !== null;
  const fulfil = useEffectEvent(() => {
    const wish = peekWish();
    if (wish?.want !== "create" || wish.slug !== city.slug) return;
    forgetWish();
    if (draft) begin({ draft, signed: true });
  });
  useEffect(() => {
    if (!known) return;
    const timer = setTimeout(() => fulfil());
    return () => clearTimeout(timer);
  }, [known]);

  return (
    <StageContext.Provider
      value={{
        city,
        config,
        events,
        now,
        draft: making ? null : draft,
        open,
        create,
        resume: () => draft && begin({ draft, signed: false }),
        drop: () => save(null),
      }}
    >
      {children}
      {opened && /^[0-9a-f-]{36}$/.test(opened) && (
        <EventDialog size="post" label={t.events.open} close={close}>
          <EventPost
            key={opened}
            id={opened}
            today={now?.date ?? null}
            returnTo={"/?event=" + opened}
            leaving={leaving}
            changed={events.load}
          />
        </EventDialog>
      )}
      {making && now && (
        <CreateEvent
          key={making.draft.requestId}
          start={making.draft}
          signedJustNow={making.signed}
          city={city}
          config={config.config ?? emptyConfig}
          now={now}
          keep={save}
          leaving={leaving}
          created={() => void events.load()}
          close={() => make(null)}
          show={open}
        />
      )}
      {busyWith && (
        <EventDialog
          size="step"
          label={t.events.busyTitle}
          close={() => stop(null)}
        >
          <div className="ev-step">
            <StepTitle>{t.events.busyTitle}</StepTitle>
            <p>{t.events.busyNote}</p>
            <button className="ev-dark" onClick={() => open(busyWith)}>
              {t.events.busyOpen}
            </button>
          </div>
        </EventDialog>
      )}
    </StageContext.Provider>
  );
}

/** With four events the city shows a feed, and its scene gets lower. */
export function useCrowded() {
  return (useStage().events.found?.events.length ?? 0) > inScene;
}

function Cards({ list }: { list: CityEvents["events"] }) {
  const { city, now, open } = useStage();
  const { likes } = useMe();
  return list.map((card) => (
    <CardButton
      key={card.id}
      card={card}
      city={city.slug}
      today={now?.date ?? null}
      liked={likes.includes(card.id)}
      open={() => open(card.id)}
    />
  ));
}

function MyDraft() {
  const e = useLanguage().t.events;
  const { city, config, now, draft, resume, drop } = useStage();
  if (!draft) return null;
  return (
    <div className="ev-mine">
      <DraftCard
        draft={draft}
        city={city}
        config={config.config ?? emptyConfig}
        today={now?.date ?? null}
      />
      <div>
        <strong>{e.draftNote}</strong>
        <button className="ev-light" onClick={resume}>
          {e.resume}
        </button>
        <button className="ev-link" onClick={drop}>
          {e.drop}
        </button>
      </div>
    </div>
  );
}

/** What lies in the scene: ideas alone, or up to three events with ideas next to them. */
export function SceneEvents({
  phase,
  still,
}: {
  phase: Phase;
  still: boolean;
}) {
  const { t } = useLanguage();
  const e = t.events;
  const { city, config, events, create } = useStage();
  const list = events.found?.events ?? [];
  const crowded = useCrowded();
  // Nothing jumps: the ideas wait for the answer about events.
  if ((!events.found && !events.failed) || (!config.config && !config.failed))
    return (
      <>
        <h1>{t.start[phase]}</h1>
        <div className="ev-wait" />
      </>
    );
  const ideas = ideasFor(config.config ?? emptyConfig, phase);
  const make = (template: Template | null) => (
    <IdeaButton
      key={template?.code ?? "own"}
      template={template}
      sun={city.sun}
      pick={() => create(template)}
    />
  );
  return (
    <>
      <h1>{t.start[phase]}</h1>
      <MyDraft />
      {crowded ? null : list.length ? (
        <>
          <p>{list.length < inScene ? e.lead : e.leadFull}</p>
          <div className="ev-now">
            <Cards list={list} />
            {list.length < inScene && (
              <div className="ev-makes">
                {ideas.slice(0, list.length === 1 ? 3 : 1).map(make)}
                {make(null)}
              </div>
            )}
          </div>
          {list.length === inScene && (
            <button className="ev-light" onClick={() => create(null)}>
              <Plus />
              {e.make}
            </button>
          )}
        </>
      ) : (
        <>
          <p>{config.failed ? t.start.noIdeas : t.start.lead}</p>
          <IdeaRail still={still}>{[...ideas, null].map(make)}</IdeaRail>
        </>
      )}
    </>
  );
}

/** Meetings that have started, and the feed of a lively city. */
export function EventsBelow() {
  const { t } = useLanguage();
  const e = t.events;
  const { events, create } = useStage();
  const crowded = useCrowded();
  const list = events.found?.events ?? [];
  const yours = events.found?.yours ?? [];
  return (
    <>
      {yours.length > 0 && (
        <section className="ev-below" aria-labelledby="ev-yours">
          <h2 id="ev-yours">{e.yours}</h2>
          <div className="ev-feed">
            <Cards list={yours} />
          </div>
        </section>
      )}
      {crowded && (
        <section className="ev-below" aria-labelledby="ev-soon">
          <h2 id="ev-soon">{e.soon}</h2>
          <div className="ev-feed">
            <Cards list={list.slice(0, 4)} />
            <button className="ev-newone" onClick={() => create(null)}>
              <span>
                <Plus />
              </span>
              {e.make}
            </button>
            <Cards list={list.slice(4)} />
          </div>
        </section>
      )}
      {events.failed && !events.found && (
        <p role="status">
          {e.offlineList}{" "}
          <button className="ev-link" onClick={() => void events.load()}>
            {t.retry}
          </button>
        </p>
      )}
    </>
  );
}
