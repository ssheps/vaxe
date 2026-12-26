import { useId, useRef, useState } from "react";
import { useLanguage } from "../../i18n/language";

/** The one thing asked for before something is saved under a name. */
export function EmailForm({
  label,
  back,
  done,
}: {
  label: string;
  back: () => void;
  done: (email: string) => void;
}) {
  const text = useLanguage().t.start;
  const input = useRef<HTMLInputElement>(null);
  const [wrong, fail] = useState(false);
  const error = useId();
  return (
    <form
      className="event-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const field = input.current;
        if (!field) return;
        const address = field.value.trim();
        if (address && field.validity.valid) return done(address);
        fail(true);
        field.focus();
      }}
    >
      <input
        ref={input}
        type="email"
        name="email"
        autoComplete="email"
        maxLength={254}
        aria-label={text.email}
        placeholder="name@example.com"
        aria-invalid={wrong}
        aria-describedby={error}
        onChange={() => fail(false)}
      />
      <p id={error} role="alert">
        {wrong && text.emailError}
      </p>
      <div className="geo-actions">
        <button className="primary">{label}</button>
        <button type="button" className="soft" onClick={back}>
          {text.back}
        </button>
      </div>
    </form>
  );
}
