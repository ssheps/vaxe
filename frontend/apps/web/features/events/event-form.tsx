import { useEffect, useRef, useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import type { CityConfig } from "../city/city-config";
import { daylight, type SunDay } from "../city/sun-model";
import type { Draft } from "./draft";
import { Trouble } from "./dialog";
import { earliest, whenText } from "./model";
import { clockText } from "../city/sun-model";
import { PicturePicker } from "./picture-picker";
import type { Now } from "./use-now";
import { useTrouble } from "./use-trouble";
import { Where } from "./where";
import { When } from "./when";

export type Field = "title" | "about" | "time" | "place";
export type Errors = Partial<Record<Field, string>>;
/** Which part of the form a refusal of the server is about. */
export const fieldOf: Record<string, Field> = {
  title_unreadable: "title",
  about_unreadable: "about",
  title_unkind: "title",
  about_unkind: "about",
  place_unkind: "place",
  time_too_early: "time",
  time_too_late: "time",
  time_invalid: "time",
  place_outside: "place",
};

export function EventForm({
  draft,
  set,
  city,
  config,
  now,
  member,
  experienced,
  refused,
  submit,
}: {
  draft: Draft;
  set: (change: Partial<Draft>) => void;
  city: { slug: string; sun: SunDay | null; painted: boolean };
  config: CityConfig;
  now: Now;
  member: boolean;
  /** Has already led a meeting that took place. */
  experienced: boolean;
  refused: Errors;
  submit: () => void;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const words = useTrouble();
  const [errors, fail] = useState(refused);
  const [mistyped, mistype] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const template = config.templates.find((item) => item.code === draft.kind);
  const asks: Record<string, string> = t.eventAsk;
  const phase = daylight(city.sun, draft.at).phase;
  const dark = ["night", "predawn", "evening"].includes(phase);
  const change = (field: Field, value: Partial<Draft>) => {
    fail((old) => ({ ...old, [field]: undefined }) as Errors);
    set(value);
  };

  // The server sent the person back: show the field it is about.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, []);

  function check(event: FormEvent) {
    event.preventDefault();
    const found: Errors = {};
    if (!draft.title.trim()) found.title = "title_empty";
    if (
      mistyped ||
      draft.at < earliest(now, draft.date, config.limits.leadMinutes)
    )
      found.time = "time_too_early";
    if (!draft.place.trim()) found.place = "place_empty";
    fail(found);
    if (!Object.keys(found).length) return submit();
    setTimeout(() =>
      form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
    );
  }
  return (
    <form ref={form} className="ev-new" noValidate onSubmit={check}>
      <div
        className="ev-banner"
        data-light={phase}
        data-dark={dark || undefined}
      >
        {city.painted && (
          <span
            key={phase}
            className="ev-banner-art"
            style={{ backgroundImage: `url(/${city.slug}-${phase}.webp)` }}
          />
        )}
        <label>
          {e.title}
          <span>
            <textarea
              className="ev-field"
              rows={1}
              maxLength={config.limits.title}
              placeholder={e.titleHint}
              value={draft.title}
              aria-invalid={!!errors.title}
              aria-describedby="title-error"
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
              onChange={(event) =>
                change("title", {
                  title: event.target.value.replace(/\n/g, " "),
                })
              }
            />
            <Pencil />
          </span>
        </label>
        <Trouble
          id="title-error"
          text={errors.title ? words(errors.title) : null}
        />
        <strong>
          {whenText(locale, e, draft.date, clockText(draft.at), now.date, true)}
        </strong>
      </div>
      <div className="ev-columns">
        <When
          date={draft.date}
          at={draft.at}
          set={(value) => change("time", value)}
          now={now}
          days={config.limits.days}
          lead={config.limits.leadMinutes}
          sun={city.sun}
          mistyped={mistype}
          trouble={errors.time ? words(errors.time) : null}
        />
        <section className="ev-about" aria-labelledby="ev-about">
          <h3 id="ev-about">{e.about}</h3>
          <textarea
            className="ev-field"
            rows={6}
            maxLength={config.limits.about}
            aria-label={e.about}
            placeholder={asks[draft.kind] ?? asks.own}
            value={draft.about}
            aria-invalid={!!errors.about}
            aria-describedby="about-error"
            onChange={(event) => change("about", { about: event.target.value })}
          />
          <Trouble
            id="about-error"
            text={errors.about ? words(errors.about) : null}
          />
          <div className="ev-chips">
            {template?.phrases.map((phrase) => {
              const sentence = phrase + ".";
              const on = draft.about.includes(sentence);
              return (
                <button
                  key={phrase}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    change("about", {
                      about: (on
                        ? draft.about
                            .replace(sentence, "")
                            .replace(/ {2,}/g, " ")
                        : draft.about.trim() + " " + sentence
                      )
                        .trim()
                        .slice(0, config.limits.about),
                    })
                  }
                >
                  {phrase}
                </button>
              );
            })}
          </div>
        </section>
        <Where
          slug={city.slug}
          places={config.places}
          bounds={config.bounds}
          value={draft}
          set={(value) => change("place", value)}
          trouble={errors.place ? words(errors.place) : null}
        />
        {member && (
          <section className="ev-looks" aria-labelledby="ev-looks">
            <h3 id="ev-looks">{e.picture}</h3>
            <PicturePicker draft={draft} set={set} />
            {experienced && (
              <label className="ev-check">
                <input
                  type="checkbox"
                  checked={draft.approve}
                  onChange={(event) => set({ approve: event.target.checked })}
                />
                <span>
                  {e.approve}
                  <small>{e.approveNote}</small>
                </span>
              </label>
            )}
          </section>
        )}
      </div>
      <div className="ev-foot">
        <button className="ev-dark">{e.create}</button>
        <small>{member ? e.footMember : e.footGuest}</small>
      </div>
    </form>
  );
}
