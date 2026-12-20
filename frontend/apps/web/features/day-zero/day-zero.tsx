"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  Clock3,
  MapPin,
  Send,
  UsersRound,
  X,
} from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { Logo, LanguagePicker } from "../city/city-header";
import { Modal } from "../city/modal";
import { useLocalState } from "../use-local-state";
import { ideas } from "./ideas";
import { dayText } from "./messages";
import { noPlans, parsePlans, planIds, type PlanId } from "./model";
import { Invitation } from "./invitation";
import { Phrasebook } from "./phrasebook";

function LocalTime() {
  const [time, setTime] = useState("");
  const { locale } = useLanguage();
  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
    });
    function tick() {
      setTime(clock.format(new Date()));
    }
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 10000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);
  return (
    <span className="city-time">
      <Clock3 />
      <time>{time}</time>
      {dayText[locale].local}
    </span>
  );
}

type Panel = "saved" | "details" | "invite" | "inviteFromPlan";

export function DayZero() {
  const { t, locale } = useLanguage();
  const text = dayText[locale];
  const [picked, pick] = useState<PlanId>("coffee");
  const [panel, show] = useState<Panel | null>(null);
  const {
    value: saved,
    save,
    offline,
    damaged,
  } = useLocalState("vaxe.nhatrang.day-zero.plans-v1", noPlans, parsePlans);
  const plans = ideas[locale];
  const plan = plans[picked];
  const stored = saved.includes(picked);
  const warning = offline ? t.offline : damaged ? t.damaged : null;
  function remove(id: PlanId) {
    save(saved.filter((item) => item !== id));
  }
  function close() {
    show(null);
  }
  const invite = (
    <button
      className="soft invite"
      onClick={() => show(panel === "details" ? "inviteFromPlan" : "invite")}
    >
      <Send />
      {text.invite}
    </button>
  );
  return (
    <div className="city-preview day-zero">
      <header>
        <div className="wrap zero-bar">
          <Logo href="/day-zero" />
          <span className="city-name">
            <MapPin />
            {t.city}
          </span>
          <LocalTime />
          <LanguagePicker />
          <button
            className="my-plans"
            aria-label={text.plans}
            onClick={() => show("saved")}
          >
            <Bookmark fill={saved.length ? "currentColor" : "none"} />
            <span>{text.plans}</span>
            {saved.length > 0 && <b>{saved.length}</b>}
          </button>
        </div>
      </header>
      <main className="wrap">
        {warning && (
          <p role="status" className="explain">
            {warning}
          </p>
        )}
        <section className="welcome" aria-labelledby="day-title">
          <div className="panorama" />
          <div className="intro">
            <div className="duration" role="group" aria-label={text.length}>
              {planIds.map((id) => (
                <button
                  key={id}
                  aria-pressed={picked === id}
                  onClick={() => pick(id)}
                >
                  {plans[id].duration}
                </button>
              ))}
            </div>
            <div aria-live="polite" aria-atomic="true">
              <div key={picked} className="summary">
                <h1 id="day-title">
                  {plan.title}
                  <svg aria-hidden="true" viewBox="0 0 38 38">
                    <path d="m5 16 4-12M15 22 29 9M21 32l13-2" />
                  </svg>
                </h1>
                <p>{plan.description}</p>
              </div>
            </div>
            <div className="choices">
              <button className="primary" onClick={() => show("details")}>
                {text.open}
                <ArrowRight />
              </button>
              {invite}
            </div>
          </div>
        </section>
        <Phrasebook />
        <p className="disclosure">
          <UsersRound />
          {text.empty}
        </p>
      </main>
      {panel && (
        <Modal key={panel} close={close}>
          <small>
            {t.city} ·{" "}
            {panel === "saved" ? text.idea : plan.duration + " · " + text.idea}
          </small>
          {panel === "saved" ? (
            <>
              <h2 id="modal-title">{text.plans}</h2>
              {saved.length ? (
                saved.map((id) => (
                  <div className="saved-plan" key={id}>
                    <button
                      onClick={() => {
                        pick(id);
                        show("details");
                      }}
                    >
                      <span>
                        {plans[id].title}
                        <small>{plans[id].duration}</small>
                      </span>
                      <ArrowRight />
                    </button>
                    <button
                      className="circle"
                      aria-label={text.remove + " · " + plans[id].title}
                      onClick={() => remove(id)}
                    >
                      <X />
                    </button>
                  </div>
                ))
              ) : (
                <p>{text.noPlans}</p>
              )}
              <button className="primary choose" onClick={close}>
                {text.choose}
              </button>
            </>
          ) : panel === "details" ? (
            <>
              <h2 id="modal-title">{plan.title}</h2>
              <ol className="itinerary">
                {plan.steps.map(([minutes, title, body]) => (
                  <li key={title}>
                    <small>
                      {minutes} {text.mins}
                    </small>
                    <div>
                      <h3>{title}</h3>
                      <p>{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="choices">
                <button
                  className="primary"
                  aria-pressed={stored}
                  onClick={() =>
                    stored ? remove(picked) : save([...saved, picked])
                  }
                >
                  {stored ? <Check /> : <Bookmark />}
                  {stored ? (
                    <>
                      {text.saved}
                      <span className="visually-hidden"> · {text.remove}</span>
                    </>
                  ) : (
                    text.save
                  )}
                </button>
                {invite}
              </div>
            </>
          ) : (
            <Invitation
              draft={plan.invitation}
              cancel={() => show(panel === "inviteFromPlan" ? "details" : null)}
            />
          )}
          {warning && (
            <p role="status" className="explain">
              {warning}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
