import { useState } from "react";
import { ArrowUpRight, Send } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { dayText } from "../day-zero/messages";
import { Invitation } from "../day-zero/invitation";
import { Modal } from "./modal";
export function WalkPlan({ asset = null }: { asset?: string | null }) {
  const {
    locale,
    t: { place: p },
  } = useLanguage();
  const ui = dayText[locale];
  const [index, pick] = useState(1);
  const [panel, show] = useState<"plan" | "invite" | null>(null);
  const title = [p.short, p.walk, p.long][index];
  return (
    <section className="welcome geo-plan">
      <div
        className="panorama"
        style={{
          backgroundImage: asset
            ? "url(" + asset + "),url(/sketchbook.svg)"
            : "url(/sketchbook.svg)",
        }}
      />
      <div className="intro">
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
        <h2>{title}</h2>
        <p>{[p.shortIntro, p.walkIntro, p.longIntro][index]}</p>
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
