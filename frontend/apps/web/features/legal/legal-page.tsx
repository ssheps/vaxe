"use client";
import "../events/events.css";
import "./legal.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import Markdown from "react-markdown";
import { useLanguage } from "../../i18n/language";
import { LanguagePicker, Logo } from "../city/city-header";
import { fill } from "../events/model";
import { loadLegalText } from "./api";
import type { LegalText } from "./model";

/** What people accept. An old version stays at its address: letters lead there. */
export function LegalPage({ path }: { path: string }) {
  const { t, locale } = useLanguage();
  const [found, show] = useState<{
    locale: string;
    text: LegalText | null | "failed";
  } | null>(null);
  const [attempt, again] = useState(0);
  useEffect(() => {
    const stop = new AbortController();
    loadLegalText(locale, path, stop.signal).then(
      (text) => show({ locale, text }),
      () => {
        if (!stop.signal.aborted) show({ locale, text: "failed" });
      },
    );
    return () => stop.abort();
  }, [locale, path, attempt]);
  // The text in the previous language is not an answer.
  const text = found?.locale === locale ? found.text : undefined;
  return (
    <>
      <header>
        <div className="wrap bar">
          <Logo />
          <LanguagePicker />
        </div>
      </header>
      <main className="wrap ev-page">
        <article className="ev-frame legal">
          {text === undefined ? (
            <p role="status">{t.loading}</p>
          ) : text === "failed" ? (
            <>
              <p role="alert">{t.eventErrors.offline}</p>
              <button
                className="ev-dark"
                onClick={() => {
                  show(null);
                  again(attempt + 1);
                }}
              >
                {t.retry}
              </button>
            </>
          ) : text === null ? (
            <h1 className="ev-title">{t.legal.missing}</h1>
          ) : (
            <>
              {text.draft && (
                <strong className="legal-draft">{t.legal.draft}</strong>
              )}
              <h1 className="ev-title">{text.title}</h1>
              <small>
                {fill(t.legal.version, {
                  version: text.version,
                  date: new Intl.DateTimeFormat(locale, {
                    dateStyle: "long",
                    timeZone: "UTC",
                  }).format(new Date(text.effectiveAt)),
                })}
              </small>
              <Markdown>{text.body}</Markdown>
            </>
          )}
        </article>
        <Link href="/" className="ev-line">
          {t.events.toCity}
        </Link>
      </main>
    </>
  );
}
