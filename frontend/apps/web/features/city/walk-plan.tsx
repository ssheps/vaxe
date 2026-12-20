import { useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { dayText } from "../day-zero/messages";
import { Invitation } from "../day-zero/invitation";
import { Modal } from "./modal";
import { DaylightStrip, useCityMinutes } from "./daylight";
import type { City } from "./locations";
import { daylight, type Phase } from "./sun-model";

const durations = [15, 45, 120];
/** The plan that suits the light best is open first. */
const best: Record<Phase, number> = {
  night: 0,
  predawn: 0,
  sunrise: 0,
  day: 1,
  late: 1,
  golden: 0,
  evening: 1,
};
export function WalkPlan({
  city,
  main = false,
  waiting = false,
}: {
  city?: City;
  main?: boolean;
  waiting?: boolean;
}) {
  const {
    locale,
    t: { place: p, sun: s },
  } = useLanguage();
  const ui = dayText[locale];
  const minutes = useCityMinutes(city?.timeZone);
  const sun = city?.sun ?? null;
  const light = daylight(sun, minutes ?? 720);
  const { phase } = light;
  const [picked, pick] = useState<number | null>(null);
  const index = picked ?? best[phase];
  const [panel, show] = useState<"plan" | "invite" | null>(null);
  const Title = main ? "h1" : "h2";
  const usual = {
    title: [p.short, p.walk, p.long][index],
    intro: [p.shortIntro, p.walkIntro, p.longIntro][index],
  };
  const ideas = {
    night: { title: s.night, intro: s.nightIntro },
    predawn: { title: s.predawn, intro: s.predawnIntro },
    sunrise: { ...usual, title: s.sunrise },
    day: usual,
    late: { ...usual, title: s.late },
    golden: { title: s.golden, intro: s.goldenIntro },
    evening: { title: s.evening, intro: s.eveningIntro },
  };
  const { title, intro } = index === best[phase] ? ideas[phase] : usual;
  const scene = ["night", "predawn", "evening"].includes(phase)
    ? "url(/sketchbook-night.svg)"
    : city
      ? "url(/sketchbook-day.svg)"
      : "url(/sketchbook.svg)";
  return (
    <section
      className={"welcome geo-plan" + (waiting ? " waiting" : "")}
      data-light={city && phase}
    >
      <div
        className="panorama"
        data-photo={city?.asset ? "" : undefined}
        style={{
          backgroundImage: city?.asset
            ? "url(" + city.asset + ")," + scene
            : scene,
        }}
      />
      <div className="intro">
        {(city || waiting) && (
          <DaylightStrip
            sun={sun}
            light={light}
            minutes={minutes}
            duration={durations[index] ?? 45}
          />
        )}
        <div className="geo-actions">
          {["15 " + ui.mins, "45 " + ui.mins, p.hours].map((label, i) => (
            <button
              className="soft"
              aria-pressed={i === index}
              onClick={() => pick(i)}
              key={label}
            >
              {label}
            </button>
          ))}
        </div>
        <Title>{title}</Title>
        <p>{intro}</p>
        <div className="geo-actions">
          <button className="primary" onClick={() => show("plan")}>
            {ui.open}
            <ArrowUpRight />
          </button>
          <button className="soft" onClick={() => show("invite")}>
            <Send />
            {ui.invite}
          </button>
        </div>
      </div>
      {panel && (
        <Modal close={() => show(null)}>
          {panel === "invite" ? (
            <Invitation draft={p.invite} cancel={() => show(null)} />
          ) : (
            <>
              <h2 id="modal-title">{title}</h2>
              <p>{[p.shortSteps, p.walkSteps, p.longSteps][index]}</p>
              <button className="primary" onClick={() => show("invite")}>
                {ui.invite}
              </button>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
