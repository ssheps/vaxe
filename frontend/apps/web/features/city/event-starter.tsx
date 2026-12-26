import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useLanguage } from "../../i18n/language";
import { useLocalState } from "../use-local-state";
import { EmailForm } from "./email-form";
import { IdeaRail } from "./idea-rail";
import {
  byPhone,
  eventDays,
  ideas,
  lightAt,
  networks,
  noEvent,
  parseContact,
  parseEvent,
  usualTime,
  type CityEvent,
  type Network,
} from "./event-model";
import type { City } from "./locations";
import { clockText, type Phase } from "./sun-model";

type Step = "pick" | "form" | "register" | "event";

/** Asks for nothing until there is an event to save. A demo: nothing leaves the browser yet. */
export function EventStarter({
  city,
  phase,
  email,
  register,
  still,
  onStep,
}: {
  city: City;
  phase: Phase;
  email: string;
  register: (email: string) => void;
  still: boolean;
  onStep: (busy: boolean) => void;
}) {
  const { t, locale } = useLanguage();
  const text = t.start;
  // The email and the contact are never stored here.
  const { value: stored, save } = useLocalState(
    "vaxe.first-event.v1",
    noEvent,
    parseEvent,
  );
  const mine = stored?.slug === city.slug ? stored : null;
  const [draft, edit] = useState<CityEvent | null>(null);
  const [chosen, go] = useState<Step | null>(null);
  const step = chosen ?? (mine ? "event" : "pick");
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    onStep(step !== "pick");
  }, [step, onStep]);
  useEffect(() => {
    if (chosen) title.current?.focus();
  }, [chosen]);

  const dateText = (date: string) =>
    new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(new Date(date));
  function create(event: CityEvent) {
    save(event);
    go("event");
  }

  if (step === "form" && draft)
    return (
      <EventForm
        draft={draft}
        city={city}
        dateText={dateText}
        heading={
          <h1 ref={title} tabIndex={-1}>
            {text.form}
          </h1>
        }
        back={() => go("pick")}
        done={(event) => {
          edit(event);
          if (email) create(event);
          else go("register");
        }}
      />
    );
  if (step === "register" && draft)
    return (
      <>
        <h1 ref={title} tabIndex={-1}>
          {text.register}
        </h1>
        <p>{text.registerWhy}</p>
        <EmailForm
          label={text.create}
          back={() => go("form")}
          done={(address) => {
            register(address);
            create(draft);
          }}
        />
      </>
    );
  if (step === "event" && mine)
    return (
      <EventCard
        event={mine}
        when={dateText(mine.date) + ", " + mine.time}
        heading={(label) => (
          <h1 ref={title} tabIndex={-1}>
            {label}
          </h1>
        )}
        publish={() => save({ ...mine, published: true })}
        remove={() => {
          save(null);
          go("pick");
        }}
      />
    );
  return (
    <>
      <h1 ref={title} tabIndex={-1}>
        {text[phase]}
      </h1>
      <p>{text.lead}</p>
      <IdeaRail
        order={ideas[phase]}
        sun={city.sun}
        still={still}
        pick={(kind) => {
          edit({
            slug: city.slug,
            kind,
            title: kind === "own" ? "" : text[kind],
            date: eventDays(city.timeZone, new Date())[0] ?? "",
            time: usualTime(kind, city.sun),
            place: "",
            published: false,
          });
          go("form");
        }}
      />
    </>
  );
}

function EventForm({
  draft,
  city,
  dateText,
  heading,
  back,
  done,
}: {
  draft: CityEvent;
  city: City;
  dateText: (date: string) => string;
  heading: ReactNode;
  back: () => void;
  done: (event: CityEvent) => void;
}) {
  const text = useLanguage().t.start;
  const [event, edit] = useState(draft);
  const [organised, need] = useState(false);
  const [error, fail] = useState<"whatError" | "timeError" | null>(null);
  const [days] = useState(() => eventDays(city.timeZone, new Date()));
  const set = (change: Partial<CityEvent>) => {
    fail(null);
    edit({ ...event, ...change });
  };
  const sun = city.sun?.status === "normal" ? city.sun : null;
  const light = ["dawn", "yoga", "own"].includes(event.kind)
    ? lightAt(sun, event.time)
    : null;
  function submit(e: FormEvent) {
    e.preventDefault();
    const name = event.title.trim();
    if (!name) return fail("whatError");
    if (!event.time) return fail("timeError");
    done({ ...event, title: name, place: event.place.trim() });
  }
  return (
    <form className="event-form" onSubmit={submit} noValidate>
      {heading}
      <label>
        {text.what}
        <input
          value={event.title}
          maxLength={70}
          aria-invalid={error === "whatError"}
          aria-describedby="event-error"
          onChange={(e) => set({ title: e.target.value })}
        />
      </label>
      {event.kind === "own" && (
        <fieldset>
          <legend>{text.needs}</legend>
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              className="soft"
              aria-pressed={organised === value}
              onClick={() => need(value)}
            >
              {value ? text.organised : text.simple}
            </button>
          ))}
        </fieldset>
      )}
      <div role="status">{organised && <p>{text.locked}</p>}</div>
      {!organised && (
        <>
          <fieldset>
            <legend>{text.when}</legend>
            {days.map((date, i) => (
              <button
                key={date}
                type="button"
                className="soft"
                aria-pressed={event.date === date}
                onClick={() => set({ date })}
              >
                {i === days.length - 1 ? text.tomorrow : dateText(date)}
              </button>
            ))}
          </fieldset>
          <div className="event-row">
            <label>
              {text.time}
              <input
                type="time"
                value={event.time}
                aria-invalid={error === "timeError"}
                aria-describedby="event-light event-error"
                onChange={(e) => set({ time: e.target.value })}
              />
            </label>
            <label>
              {text.where}
              <input
                value={event.place}
                maxLength={80}
                placeholder={text.whereHint}
                aria-describedby="event-place"
                onChange={(e) => set({ place: e.target.value })}
              />
            </label>
          </div>
          <small>
            <span id="event-light">
              {sun &&
                light &&
                text[light].replace(
                  "{time}",
                  clockText(
                    light === "early" ? (sun.dawn ?? sun.sunrise) : sun.sunset,
                  ),
                ) + ". "}
            </span>
            <span id="event-place">{text.whereNote}</span>
          </small>
        </>
      )}
      <p id="event-error" role="alert">
        {error && text[error]}
      </p>
      <div className="geo-actions">
        {!organised && <button className="primary">{text.save}</button>}
        <button type="button" className="soft" onClick={back}>
          {text.back}
        </button>
      </div>
    </form>
  );
}

function EventCard({
  event,
  when,
  heading,
  publish,
  remove,
}: {
  event: CityEvent;
  when: string;
  heading: (label: string) => ReactNode;
  publish: () => void;
  remove: () => void;
}) {
  const text = useLanguage().t.start;
  const [network, pick] = useState<Network>("telegram");
  const [handle, type] = useState("");
  const [wrong, fail] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <div role="status">
        {heading(event.published ? text.published : text.created)}
      </div>
      <div className="event-card">
        <strong>{event.title}</strong>
        <span>{[when, event.place].filter(Boolean).join(" · ")}</span>
        <small>{event.published ? text.first : text.hidden}</small>
      </div>
      {event.published ? (
        <p>{text.demo}</p>
      ) : (
        <form
          className="event-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const found = parseContact(network, handle);
            fail(!found);
            if (found) publish();
            else input.current?.focus();
          }}
        >
          <fieldset>
            <legend>{text.contact}</legend>
            {(Object.keys(networks) as Network[]).map((code) => (
              <button
                key={code}
                type="button"
                className="soft"
                aria-pressed={network === code}
                onClick={() => {
                  pick(code);
                  fail(false);
                }}
              >
                {networks[code]}
              </button>
            ))}
          </fieldset>
          <div className="event-inline">
            <input
              ref={input}
              type={byPhone(network) ? "tel" : "text"}
              aria-label={
                networks[network] +
                ": " +
                (byPhone(network) ? text.phone : text.nick)
              }
              placeholder={byPhone(network) ? "+84 …" : "@vaxe"}
              maxLength={100}
              value={handle}
              aria-invalid={wrong}
              aria-describedby="contact-note contact-error"
              onChange={(e) => {
                type(e.target.value);
                fail(false);
              }}
            />
            <button className="primary">{text.publish}</button>
          </div>
          <p id="contact-error" role="alert">
            {wrong && text.contactError}
          </p>
          <small id="contact-note">{text.contactWhy}</small>
        </form>
      )}
      <button className="text-button" onClick={remove}>
        {text.remove}
      </button>
    </>
  );
}
