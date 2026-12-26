import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { EmailForm } from "./email-form";

/** A note needs an email and nothing else. A demo: it stays in memory. */
export function FirstNote({
  email,
  register,
}: {
  email: string;
  register: (email: string) => void;
}) {
  const { t } = useLanguage();
  const text = t.note;
  const questions = [text.q1, text.q2, text.q3, text.q4];
  const [index, ask] = useState(0);
  const [note, write] = useState("");
  const [empty, fail] = useState(false);
  const [step, go] = useState<"write" | "email" | "done" | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (step === "write") field.current?.focus();
    else if (step) title.current?.focus();
  }, [step]);
  return (
    <section className="first-note" aria-labelledby="note-title">
      <h2 id="note-title" ref={title} tabIndex={-1}>
        {step === "email"
          ? text.email
          : step === "done"
            ? text.done
            : text.title}
      </h2>
      {step === "email" ? (
        <EmailForm
          label={text.save}
          back={() => go("write")}
          done={(address) => {
            register(address);
            go("done");
          }}
        />
      ) : step === "done" ? (
        <>
          <blockquote>{note.trim()}</blockquote>
          <small>{t.start.demo}</small>
        </>
      ) : (
        <form
          className="event-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) return go(email ? "done" : "email");
            fail(true);
            field.current?.focus();
          }}
        >
          <label>
            {questions[index]}
            <textarea
              ref={field}
              rows={3}
              maxLength={500}
              value={note}
              placeholder={text.hint}
              aria-invalid={empty}
              aria-describedby="note-error"
              onChange={(e) => {
                write(e.target.value);
                fail(false);
              }}
            />
          </label>
          <p id="note-error" role="alert">
            {empty && text.empty}
          </p>
          <div className="geo-actions">
            <button className="primary">{text.send}</button>
            <button
              type="button"
              className="soft"
              onClick={() => ask((index + 1) % questions.length)}
            >
              <RefreshCw />
              {text.another}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
