import { useRef, useState, type CSSProperties } from "react";
import { CalendarDays, ChevronDown, Clock } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { lightAt } from "../city/event-model";
import { clockText, type SunDay } from "../city/sun-model";
import { Trouble } from "./dialog";
import { addDays, dayText, daysFrom, earliest, fill, readTime } from "./model";
import type { Now } from "./use-now";

const pad = (n: number) => String(n).padStart(2, "0");
const last = 1425;

/** The strip of the day: night, dawn, noon and dusk of this city. */
function dayGradient(sun: SunDay | null) {
  const [rise, set] =
    sun?.status === "normal" ? [sun.sunrise, sun.sunset] : [360, 1080];
  const at = (minutes: number) =>
    Math.round(Math.min(1440, Math.max(0, minutes)) / 14.4) + "%";
  return `linear-gradient(90deg,#12303a,#22385a ${at(rise - 60)},#f3b9b4 ${at(rise)},#fbe9b8 ${at(rise + 60)},#d8ece5 ${at((rise + set) / 2 - 40)},#fbe3a4 ${at(set - 120)},#f0917a ${at(set - 10)},#56497a ${at(set + 60)},#12303a ${at(set + 220)})`;
}

export function When({
  date,
  at,
  set,
  now,
  days,
  lead,
  sun,
  trouble,
  mistyped,
}: {
  date: string;
  at: number;
  set: (change: { date?: string; at?: number }) => void;
  now: Now;
  /** How far ahead an event can be. */
  days: number;
  lead: number;
  sun: SunDay | null;
  trouble: string | null;
  /** The text in the field is not a time, so the form must not be sent. */
  mistyped: (value: boolean) => void;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const [open, show] = useState<"dates" | "clock" | null>(null);
  const [text, type] = useState<string | null>(null);
  const [wrong, fail] = useState(false);
  const opener = useRef<HTMLElement>(null);
  const first = earliest(now, now.date, lead) <= last ? 0 : 1;
  const chosen = daysFrom(now.date, date);
  const [scrolled, slide] = useState<number | null>(null);
  const from = Math.min(
    Math.max(scrolled ?? Math.min(first, chosen), 0),
    days - 6,
  );
  const start = chosen > from + 6 ? chosen - 6 : Math.min(from, chosen);
  const floor = earliest(now, date, lead);
  const soon = Math.ceil(floor / 15) * 15;
  const early = at < floor;
  const long = (day: string) =>
    dayText(locale, day, { weekday: "long", day: "numeric", month: "long" });

  const short = (n: number) =>
    dayText(locale, addDays(now.date, n), { day: "numeric", month: "long" });

  const shut = () => {
    show(null);
    opener.current?.focus();
  };
  const toggle = (what: "dates" | "clock", el: HTMLElement) => {
    opener.current = el;
    show(open === what ? null : what);
  };
  function setAt(value: number) {
    type(null);
    fail(false);
    mistyped(false);
    set({ at: value });
  }
  const light = lightAt(sun, at);
  const edge =
    sun?.status === "normal"
      ? light === "early"
        ? (sun.dawn ?? sun.sunrise)
        : sun.sunset
      : 0;
  const message = wrong
    ? e.timeFormat
    : early
      ? soon > last
        ? e.lateDay
        : fill(e.early, { time: clockText(soon) })
      : trouble;
  const dark = light === "early" || light === "dark";
  return (
    <section
      className="ev-whenbox"
      aria-labelledby="ev-when"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.preventDefault();
        event.stopPropagation();
        shut();
      }}
    >
      {open && (
        <button
          type="button"
          className="ev-veil"
          tabIndex={-1}
          aria-label={t.close}
          onClick={shut}
        />
      )}
      <div className="ev-row">
        <h3 id="ev-when">{e.when}</h3>
        <button
          type="button"
          className="ev-line"
          aria-expanded={open === "dates"}
          onClick={(event) => toggle("dates", event.currentTarget)}
        >
          <CalendarDays />
          <span className="visually-hidden">
            {fill(e.calendar, { date: long(date) })}
          </span>
          {short(start)} – {short(start + 6)}
          <ChevronDown />
        </button>
      </div>
      {open === "dates" && (
        <Calendar
          now={now}
          date={date}
          first={first}
          days={days}
          long={long}
          pick={(day) => {
            slide(null);
            set({ date: day });
            shut();
          }}
        />
      )}
      <div className="ev-week">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const n = start + i;
          const day = addDays(now.date, n);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={day === date}
              disabled={n < first}
              data-rest={new Date(day).getUTCDay() % 6 === 0 || undefined}
              onClick={() => {
                slide(start);
                set({ date: day });
              }}
            >
              <span className="visually-hidden">{long(day)}</span>
              <span aria-hidden="true">
                <small>{dayText(locale, day, { weekday: "short" })}</small>
                {Number(day.slice(8))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="ev-row ev-timerow">
        <span className="ev-time">
          <input
            className="ev-field"
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            aria-label={e.time}
            aria-invalid={!!message}
            aria-describedby="time-error time-light"
            placeholder="18:30"
            value={text ?? clockText(at)}
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              const typed = event.target.value.replace(/[^\d:.\s-]/g, "");
              type(typed);
              fail(false);
              const value = /\d{3,4}|\d[:.\s-]\d\d/.test(typed)
                ? readTime(typed)
                : null;
              mistyped(readTime(typed) === null);
              if (value !== null) set({ at: value });
            }}
            onBlur={() => {
              if (text === null) return;
              const value = readTime(text);
              if (value === null) fail(true);
              else setAt(value);
            }}
          />
          <button
            type="button"
            aria-label={e.clock}
            aria-expanded={open === "clock"}
            onClick={(event) => toggle("clock", event.currentTarget)}
          >
            <Clock />
          </button>
        </span>
        <small id="time-light">
          {light && fill(t.start[light], { time: clockText(edge) })}
        </small>
        {open === "clock" && (
          <Dial at={at} floor={floor} set={setAt} done={shut} />
        )}
      </div>
      <Trouble id="time-error" text={message} />
      {early && !wrong && soon <= last && (
        <button type="button" className="ev-line" onClick={() => setAt(soon)}>
          {fill(e.setTime, { time: clockText(soon) })}
        </button>
      )}
      <div
        className="ev-sky"
        style={
          {
            "--day": dayGradient(sun),
            "--off": Math.min(100, floor / 14.4) + "%",
            "--sun": dark ? "#d5e6df" : "#ffc23d",
          } as CSSProperties
        }
      >
        <span aria-hidden="true">
          <i />
        </span>
        <input
          type="range"
          min={0}
          max={last}
          step={15}
          value={Math.min(at, last)}
          aria-label={e.sky}
          aria-valuetext={clockText(at)}
          onChange={(event) =>
            setAt(Math.max(Number(event.target.value), Math.min(soon, last)))
          }
        />
        <small aria-hidden="true">
          {[0, 6, 12, 18, 24].map((h) => (
            <b key={h} style={{ left: Math.min(100, (h * 60) / 14.25) + "%" }}>
              {pad(h)}
            </b>
          ))}
        </small>
      </div>
    </section>
  );
}

function Calendar({
  now,
  date,
  first,
  days,
  long,
  pick,
}: {
  now: Now;
  date: string;
  first: number;
  days: number;
  long: (day: string) => string;
  pick: (day: string) => void;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const monday = -((new Date(now.date).getUTCDay() + 6) % 7);
  const weeks = Math.ceil((days + 1 - monday) / 7);
  return (
    <div className="ev-pop" role="group" aria-label={e.dates}>
      <div className="ev-month">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <span key={i} aria-hidden="true">
            {dayText(locale, addDays(now.date, monday + i), {
              weekday: "short",
            })}
          </span>
        ))}
        {Array.from({ length: weeks * 7 }, (_, i) => {
          const n = monday + i;
          const day = addDays(now.date, n);
          const off = n < first || n > days;
          return (
            <button
              key={day}
              type="button"
              disabled={off}
              aria-pressed={day === date}
              data-rest={new Date(day).getUTCDay() % 6 === 0 || undefined}
              onClick={() => pick(day)}
            >
              <span className="visually-hidden">
                {long(day) + (off ? ", " + e.closed : "")}
              </span>
              <span aria-hidden="true">
                {Number(day.slice(8))}
                <small>
                  {n === 0
                    ? e.todayShort
                    : day.endsWith("-01")
                      ? dayText(locale, day, { month: "short" })
                      : ""}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <p>
        {fill(e.horizon, {
          date: dayText(locale, addDays(now.date, days), {
            day: "numeric",
            month: "long",
          }),
        })}
      </p>
    </div>
  );
}

function Dial({
  at,
  floor,
  set,
  done,
}: {
  at: number;
  floor: number;
  set: (at: number) => void;
  done: () => void;
}) {
  const e = useLanguage().t.events;
  const [hand, turn] = useState<"hours" | "minutes">("hours");
  const hour = Math.floor(at / 60);
  const hours = hand === "hours";
  const marks = hours
    ? Array.from({ length: 24 }, (_, h) => ({
        value: h,
        far: h < 12,
        angle: (h % 12) * 30,
        on: h === hour,
        off: h * 60 + 55 < floor,
        pick: () => {
          const same = h * 60 + (at % 60);
          set(
            same < floor
              ? Math.min(h * 60 + 55, Math.ceil(floor / 5) * 5)
              : same,
          );
          turn("minutes");
        },
      }))
    : Array.from({ length: 12 }, (_, i) => ({
        value: i * 5,
        far: true,
        angle: i * 30,
        on: i * 5 === at % 60,
        off: hour * 60 + i * 5 < floor,
        pick: () => {
          set(hour * 60 + i * 5);
          done();
        },
      }));
  return (
    <div className="ev-pop ev-dial" role="group" aria-label={e.clock}>
      <div>
        <button
          type="button"
          aria-pressed={hours}
          aria-label={e.hours + ": " + pad(hour)}
          onClick={() => turn("hours")}
        >
          {pad(hour)}
        </button>
        :
        <button
          type="button"
          aria-pressed={!hours}
          aria-label={e.minutes + ": " + pad(at % 60)}
          onClick={() => turn("minutes")}
        >
          {pad(at % 60)}
        </button>
      </div>
      <div className="ev-face">
        <i
          style={{
            height: hours && hour >= 12 ? 71 : 110,
            transform: `rotate(${hours ? (hour % 12) * 30 : (at % 60) * 6}deg)`,
          }}
        />
        {marks.map((m) => {
          const turnBy = (m.angle * Math.PI) / 180;
          const r = m.far ? 110 : 71;
          return (
            <button
              key={hand + m.value}
              type="button"
              disabled={m.off}
              aria-pressed={m.on}
              aria-label={(hours ? e.hours : e.minutes) + ": " + pad(m.value)}
              style={{
                left: 132 + r * Math.sin(turnBy),
                top: 132 - r * Math.cos(turnBy),
              }}
              onClick={m.pick}
            >
              {pad(m.value)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
