import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useLanguage } from "../../i18n/language";
import type { CityConfig } from "../city/city-config";
import type { City } from "../city/locations";
import { placeOf } from "../city/places";
import { clockText } from "../city/sun-model";
import { createEvent, reasonOf } from "./api";
import { EventDialog, StepTitle, Trouble } from "./dialog";
import { rememberWish, type Draft } from "./draft";
import { CardFace } from "./event-card";
import { EventForm, fieldOf, type Errors } from "./event-form";
import {
  asksToSignIn,
  fill,
  isMember,
  whenText,
  type EventPost,
} from "./model";
import { PicturePicker } from "./picture-picker";
import { lookOf } from "./pictures";
import { Share } from "./share";
import { SignIn } from "./sign-in";
import { useMe } from "./use-me";
import { useTrouble } from "./use-trouble";
import type { Now } from "./use-now";

/** How the draft will look among other events. */
export function DraftCard({
  draft,
  city,
  config,
  today,
}: {
  draft: Draft;
  city: City;
  config: CityConfig;
  today: string | null;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const { lat, lng } = draft;
  const area =
    lat === null || lng === null
      ? undefined
      : config.areas.toSorted(
          (a, b) =>
            Math.hypot(a.lat - lat, a.lng - lng) -
            Math.hypot(b.lat - lat, b.lng - lng),
        )[0];
  return (
    <article className="ev-card">
      <CardFace
        look={lookOf(
          draft.picture,
          city.slug,
          draft.withPhoto ? draft.photo : null,
        )}
        title={draft.title.trim() || t.start.own}
        when={whenText(locale, e, draft.date, clockText(draft.at), today)}
        area={area?.name ?? city.name}
        company={e.idle}
      />
    </article>
  );
}

export function CreateEvent({
  start,
  signedJustNow,
  city,
  config,
  now,
  keep,
  leaving,
  close,
  created,
  show,
}: {
  start: Draft;
  /** The person has come back from Google or Apple: nothing more to ask. */
  signedJustNow: boolean;
  city: City;
  config: CityConfig;
  now: Now;
  keep: (draft: Draft | null) => void;
  leaving: () => void;
  close: () => void;
  created: () => void;
  show: (id: string) => void;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const { me, refresh } = useMe();
  const words = useTrouble();
  const account = me?.account ?? null;
  const member = isMember(me);
  const [draft, edit] = useState(start);
  const [step, go] = useState<"form" | "ready" | "check" | "done">(
    signedJustNow ? (account ? "check" : "ready") : "form",
  );
  const [errors, refuse] = useState<Errors>({});
  const [trouble, fail] = useState<string | null>(null);
  const [post, publish] = useState<EventPost | null>(null);
  const set = (change: Partial<Draft>) =>
    edit((old) => ({ ...old, ...change }));
  const change = (value: Partial<Draft>) => {
    set(value);
    keep({ ...draft, ...value });
  };

  async function send() {
    go("check");
    fail(null);
    try {
      const pause = new Promise((resolve) => setTimeout(resolve, 1200));
      const [done] = await Promise.all([createEvent(locale, draft), pause]);
      keep(null);
      publish(done);
      go("done");
      created();
      void refresh();
    } catch (error) {
      const reason = reasonOf(error);
      const field = fieldOf[reason];
      if (field) {
        refuse({ [field]: reason });
        go("form");
      } else if (asksToSignIn(reason)) {
        await refresh();
        go("ready");
      } else fail(reason);
    }
  }
  const begun = useRef(false);
  const begin = useEffectEvent(() => {
    if (step !== "check" || begun.current) return;
    begun.current = true;
    if (member) void send();
    else go("ready");
  });
  useEffect(() => {
    const timer = setTimeout(() => begin());
    return () => clearTimeout(timer);
  }, []);

  if (step === "form")
    return (
      <EventDialog
        size="form"
        label={e.form}
        close={() => {
          if (draft.about.trim() || draft.place.trim()) keep(draft);
          close();
        }}
      >
        <EventForm
          draft={draft}
          set={set}
          city={{
            slug: city.slug,
            sun: city.sun,
            painted: !!placeOf(city.slug),
          }}
          config={config}
          now={now}
          member={member}
          experienced={!!account?.experienced}
          refused={errors}
          submit={() => {
            keep(draft);
            refuse({});
            if (member) void send();
            else go("ready");
          }}
        />
      </EventDialog>
    );
  if (step === "ready")
    return (
      <EventDialog size="step" label={e.ready} close={close}>
        <div className="ev-step ev-ready">
          <StepTitle>{e.ready}</StepTitle>
          <p>{e.readyNote}</p>
          <div className="ev-made">
            <DraftCard
              draft={draft}
              city={city}
              config={config}
              today={now.date}
            />
            <PicturePicker draft={draft} set={change} />
          </div>
          <button className="ev-link" onClick={() => go("form")}>
            {e.fix}
          </button>
        </div>
        <SignIn
          embedded
          title={e.replies}
          note={e.repliesNote}
          returnTo="/"
          leaving={() => {
            rememberWish({ want: "create", slug: city.slug });
            leaving();
          }}
          done={() => void send()}
        />
      </EventDialog>
    );
  if (step === "check")
    return (
      <EventDialog size="step" label={e.check} close={close}>
        <div className="ev-step ev-checking" role="status">
          {trouble ? (
            <>
              <Trouble text={words(trouble)} />
              <button className="ev-dark" onClick={() => void send()}>
                {t.retry}
              </button>
              <button className="ev-link" onClick={() => go("form")}>
                {e.fix}
              </button>
            </>
          ) : (
            <>
              <svg viewBox="0 0 44 44" aria-hidden="true">
                <path d="M22 6v32M6 22h32M10.7 10.7l22.6 22.6M33.3 10.7 10.7 33.3" />
              </svg>
              <strong className="ev-title">{e.check}</strong>
            </>
          )}
        </div>
      </EventDialog>
    );
  return (
    <EventDialog size="step" label={e.done} close={close}>
      <div className="ev-step">
        <StepTitle>{e.done}</StepTitle>
        <p>{fill(e.doneNote, { email: account?.email ?? "" })}</p>
        {post && <Share post={post} today={now.date} />}
        <button
          className="ev-line ev-wide"
          onClick={() => post && show(post.card.id)}
        >
          {e.open}
        </button>
        <button className="ev-link" onClick={close}>
          {e.toCity}
        </button>
      </div>
    </EventDialog>
  );
}
