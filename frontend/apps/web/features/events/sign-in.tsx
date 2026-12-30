import { useState, type FormEvent } from "react";
import { useLanguage } from "../../i18n/language";
import {
  acceptDocuments,
  confirmCode,
  leaveFor,
  loadMe,
  reasonOf,
  rename,
  sendCode,
} from "./api";
import { StepTitle, Trouble } from "./dialog";
import { fill, isMember, type LegalCode } from "./model";
import { useMe } from "./use-me";
import { useTrouble } from "./use-trouble";

const google = [
  [
    "#4285F4",
    "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z",
  ],
  [
    "#34A853",
    "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z",
  ],
  [
    "#FBBC05",
    "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z",
  ],
  [
    "#EA4335",
    "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z",
  ],
] as const;
export const GoogleMark = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    {google.map(([color, d]) => (
      <path key={color} fill={color} d={d} />
    ))}
  </svg>
);
export const AppleMark = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
  </svg>
);

/** Google, Apple or a code from a letter; then a name and the documents, once. */
export function SignIn({
  title,
  note,
  returnTo,
  leaving,
  done,
  embedded = false,
}: {
  title: string;
  note: string;
  /** The page to come back to from Google or Apple. */
  returnTo: string;
  /** The page is about to be left: time to remember what the person wanted. */
  leaving: () => void;
  done: () => void;
  /** Lies under another heading, which has the focus. */
  embedded?: boolean;
}) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const { me, update } = useMe();
  const words = useTrouble();
  const unfinished = !!me?.account && !isMember(me);
  const [step, go] = useState<"choose" | "code">("choose");
  const [email, type] = useState("");
  const [code, enter] = useState("");
  const [busy, wait] = useState(false);
  const [trouble, fail] = useState<string | null>(null);

  async function attempt(action: () => Promise<void>) {
    wait(true);
    fail(null);
    try {
      await action();
    } catch (error) {
      fail(words(reasonOf(error)));
    }
    wait(false);
  }
  const leave = (provider: "google" | "apple") =>
    void attempt(async () => {
      leaving();
      await leaveFor(provider, returnTo);
    });
  function send(event: FormEvent) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return fail(e.emailError);
    void attempt(async () => {
      await sendCode(locale, email.trim());
      enter("");
      go("code");
    });
  }
  const confirm = (value: string) =>
    void attempt(async () => {
      await confirmCode(locale, email.trim(), value);
      const known = await loadMe();
      update(known);
      if (isMember(known)) done();
    });

  if (unfinished) return <WelcomeForm done={done} />;
  if (step === "code")
    return (
      <div className="ev-step">
        <StepTitle key="code">{e.codeTitle}</StepTitle>
        <p>{fill(e.codeSent, { email: email.trim() })}</p>
        <input
          className="ev-field ev-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label={e.code}
          aria-invalid={!!trouble}
          aria-describedby="code-error"
          maxLength={6}
          placeholder="000000"
          value={code}
          readOnly={busy}
          onChange={(event) => {
            const value = event.target.value.replace(/\D/g, "").slice(0, 6);
            enter(value);
            fail(null);
            if (value.length === 6) confirm(value);
          }}
        />
        <Trouble id="code-error" text={trouble} />
        <button
          className="ev-link"
          onClick={() => {
            fail(null);
            go("choose");
          }}
        >
          {e.otherEmail}
        </button>
      </div>
    );
  const can = (provider: "google" | "apple" | "email") =>
    me?.providers.includes(provider);
  return (
    <div className="ev-step">
      {embedded ? (
        <h2 className="ev-title">{title}</h2>
      ) : (
        <StepTitle key="choose">{title}</StepTitle>
      )}
      <p>{note}</p>
      {me && !me.providers.length && <p role="status">{e.noProviders}</p>}
      {can("google") && (
        <button
          className="ev-provider"
          disabled={busy}
          onClick={() => leave("google")}
        >
          <GoogleMark />
          {e.google}
        </button>
      )}
      {can("apple") && (
        <button
          className="ev-provider apple"
          disabled={busy}
          onClick={() => leave("apple")}
        >
          <AppleMark />
          {e.apple}
        </button>
      )}
      {can("email") && (
        <form className="ev-form-col" onSubmit={send} noValidate>
          <label>
            {e.byEmail}
            <input
              className="ev-field"
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              placeholder="name@example.com"
              aria-invalid={trouble === e.emailError}
              aria-describedby="sign-in-error"
              value={email}
              onChange={(event) => {
                type(event.target.value);
                fail(null);
              }}
            />
          </label>
          <Trouble id="sign-in-error" text={trouble} />
          <button className="ev-dark" disabled={busy}>
            {e.getCode}
          </button>
        </form>
      )}
    </div>
  );
}

const refusals = { terms: "refuseTerms", data: "refuseData" } as const;

function WelcomeForm({ done }: { done: () => void }) {
  const { t, locale } = useLanguage();
  const e = t.events;
  const { me, update, refresh, leave } = useMe();
  const words = useTrouble();
  // Google and Apple have told a name, it can be changed.
  const [name, type] = useState(me?.account?.name ?? "");
  const [agreed, agree] = useState<string[]>([]);
  const [busy, wait] = useState(false);
  const [trouble, fail] = useState<string | null>(null);
  const [missed, miss] = useState<LegalCode[]>([]);
  const documents = me?.mustAccept ?? [];
  // A new version needs a new tick.
  const key = (one: { code: string; version: number }) =>
    one.code + one.version;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const left = documents.filter((one) => !agreed.includes(key(one)));
    miss(left.map((one) => one.code));
    fail(null);
    if (left.length) return;
    wait(true);
    try {
      const named = await rename(name.trim());
      update(
        documents.length ? await acceptDocuments(locale, documents) : named,
      );
      done();
    } catch (error) {
      const reason = reasonOf(error);
      fail(reason === "http_422" ? e.nameError : words(reason));
      if (reason === "consent_outdated") await refresh();
      wait(false);
    }
  }
  return (
    <form className="ev-step" noValidate onSubmit={(event) => void save(event)}>
      <StepTitle key="name">{e.nameTitle}</StepTitle>
      <p>{e.nameNote}</p>
      <input
        className="ev-field"
        autoComplete="given-name"
        aria-label={e.name}
        aria-invalid={!!trouble}
        aria-describedby="name-error"
        maxLength={40}
        value={name}
        onChange={(event) => {
          type(event.target.value);
          fail(null);
        }}
      />
      <Trouble id="name-error" text={trouble} />
      {documents.map((one) => (
        <div key={key(one)}>
          <label className="ev-check ev-consent">
            <input
              type="checkbox"
              checked={agreed.includes(key(one))}
              aria-invalid={missed.includes(one.code)}
              aria-describedby={one.code + "-error"}
              onChange={(event) => {
                const on = event.target.checked;
                agree((old) =>
                  on
                    ? [...old, key(one)]
                    : old.filter((other) => other !== key(one)),
                );
                miss((old) => old.filter((code) => code !== one.code));
              }}
            />
            <Agreement code={one.code} version={one.version} />
          </label>
          <Trouble
            id={one.code + "-error"}
            text={missed.includes(one.code) ? e[refusals[one.code]] : null}
          />
        </div>
      ))}
      <button className="ev-dark" disabled={busy}>
        {e.finish}
      </button>
      <button
        type="button"
        className="ev-link"
        disabled={busy}
        onClick={() => void leave()}
      >
        {e.later}
      </button>
    </form>
  );
}

/** "I accept {document}." with a link in the middle. The page with the form stays open. */
function Agreement({ code, version }: { code: LegalCode; version: number }) {
  const e = useLanguage().t.events;
  const [before = "", after = ""] = (
    code === "terms" ? e.agreeTerms : e.agreeData
  ).split("{document}");
  return (
    <span>
      {before}
      <a href={`/legal/${code}/${version}`} target="_blank" rel="noreferrer">
        {code === "terms" ? e.termsName : e.dataName}
      </a>
      {after}
    </span>
  );
}
