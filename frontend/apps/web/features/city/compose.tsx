import { timeCodes } from "../../i18n/messages";
import { useLanguage } from "../../i18n/language";
import { useState } from "react";
import { Check } from "lucide-react";
import { interests } from "./interests";
import type { Demo, Gathering } from "./model";
export type Draft = { idea: string; interest: string };
export function Compose({
  draft,
  demo,
  create,
}: {
  draft: Draft;
  demo: Demo;
  create: (plan: Gathering) => void;
}) {
  const { t, translate } = useLanguage();
  const [title, setTitle] = useState(draft.idea);
  const [tag, setTag] = useState(draft.interest);
  const [when, setWhen] = useState("today");
  return (
    <>
      <small>
        {t.city} · {t.demo}
      </small>
      <h2 id="modal-title">{demo.plans.length ? t.newPlan : t.firstPlan}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim() || title.length > 70) return;

          create({ id: crypto.randomUUID(), title: title.trim(), when, tag });
        }}
      >
        <label>
          {t.activity}
          <input
            required
            maxLength={70}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.example}
          />
        </label>
        <label>
          {t.interest}
          <select value={tag} onChange={(e) => setTag(e.target.value)}>
            {!interests.some((item) => item.code === draft.interest) && (
              <option>{draft.interest}</option>
            )}
            {interests.map((i) => (
              <option key={i.code} value={i.code}>
                {translate(i.code)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.when}
          <select value={when} onChange={(e) => setWhen(e.target.value)}>
            {timeCodes.map((s) => (
              <option key={s} value={s}>
                {translate(s)}
              </option>
            ))}
          </select>
        </label>
        {title.length > 70 && <p role="alert">{t.shorten}</p>}
        <p>{t.privateDemo}</p>
        <button
          className="primary"
          disabled={!title.trim() || title.length > 70}
        >
          {demo.member ? t.createDemo : t.signCreate} <Check />
        </button>
      </form>
    </>
  );
}
