import { useRef, useState, type FormEvent } from "react";
import { BellRing } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { useLocalState } from "../use-local-state";
import {
  noRequests,
  parseRequests,
  requestCity,
  type RequestResult,
} from "./request-city";

export function CityRequest({ slug }: { slug: string }) {
  const {
    locale,
    t: { request: text },
  } = useLanguage();
  // Only city codes are remembered here. The address goes to the server and nowhere else.
  const { value: asked, save } = useLocalState(
    "vaxe.city-requests.v1",
    noRequests,
    parseRequests,
  );
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "sending" | RequestResult>(
    "idle",
  );
  const done = asked.includes(slug);
  const error =
    state === "invalid" || state === "limited" || state === "failed"
      ? text[state]
      : "";
  async function submit(event: FormEvent) {
    event.preventDefault();
    const field = input.current;
    if (!field || state === "sending") return;
    if (!field.value.trim() || !field.validity.valid) {
      setState("invalid");
      field.focus();
      return;
    }
    setState("sending");
    const result = await requestCity(locale, slug, field.value);
    setState(result);
    if (result === "accepted") save([...asked, slug]);
    else input.current?.focus();
  }
  return (
    <section className="city-request" aria-labelledby="request-title">
      <div role="status">
        <h2 id="request-title">{done ? text.done : text.title}</h2>
        {!done && <p>{text.why}</p>}
      </div>
      {!done && (
        <form onSubmit={submit} noValidate>
          <input
            ref={input}
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
            aria-label={text.email}
            placeholder="name@example.com"
            aria-invalid={state === "invalid"}
            aria-describedby="request-error"
            onChange={() => {
              if (error) setState("idle");
            }}
          />
          <button className="primary" aria-disabled={state === "sending"}>
            <BellRing />
            {state === "sending" ? text.sending : text.send}
          </button>
          <p id="request-error" role="alert">
            {error}
          </p>
        </form>
      )}
    </section>
  );
}
