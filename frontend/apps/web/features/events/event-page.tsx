"use client";
import "./events.css";
import { useCallback } from "react";
import Link from "next/link";
import { useLanguage } from "../../i18n/language";
import { LanguagePicker, Logo } from "../city/city-header";
import { AccountButton } from "./account";
import { EventPost } from "./event-post";

export function EventPage({ id }: { id: string }) {
  const e = useLanguage().t.events;
  const nothing = useCallback(() => {}, []);
  return (
    <>
      <header>
        <div className="wrap bar">
          <Logo />
          <LanguagePicker />
          <AccountButton leaving={nothing} />
        </div>
      </header>
      <main className="wrap ev-page">
        <h1 className="visually-hidden">{e.open}</h1>
        <div className="ev-frame">
          <EventPost
            id={id}
            // The page does not know the clock of the city, so it names the date.
            today={null}
            returnTo={"/events/" + id}
            leaving={nothing}
            changed={nothing}
          />
        </div>
        <Link href="/" className="ev-line">
          {e.toCity}
        </Link>
      </main>
    </>
  );
}
