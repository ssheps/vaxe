"use client";
import "./events.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "../../i18n/language";
import { finishSignIn, reasonOf } from "./api";
import { useTrouble } from "./use-trouble";

const started = new Map<string, Promise<string>>();

/** Google and Apple send people here. The code works once, so it is spent once. */
export function Callback() {
  const { t, locale } = useLanguage();
  const words = useTrouble();
  const query = useSearchParams();
  const code = query.get("code") ?? "";
  const state = query.get("state") ?? "";
  const [reason, fail] = useState<string | null>(null);
  useEffect(() => {
    const finish = started.get(state) ?? finishSignIn(locale, code, state);
    started.set(state, finish);
    finish.then(
      (page) => window.location.replace(page),
      (error: unknown) => fail(reasonOf(error)),
    );
  }, [code, state, locale]);
  return (
    <main className="wrap ev-page">
      <div className="ev-frame ev-step ev-checking" role="status">
        {reason ? (
          <>
            <strong>{words(reason)}</strong>
            <Link className="ev-line" href="/">
              {t.events.toCity}
            </Link>
          </>
        ) : (
          t.loading
        )}
      </div>
    </main>
  );
}
