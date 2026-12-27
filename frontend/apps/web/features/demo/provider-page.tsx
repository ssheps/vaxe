"use client";
import "./demo.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight, CircleUserRound } from "lucide-react";
import { consent, loadPeople, type Person } from "../events/api";
import { AppleMark, GoogleMark } from "../events/sign-in";
import { Face } from "../events/face";

/** An internal page, in Russian only. It has no password on purpose: nothing here is real. */
export function ProviderPage({ provider }: { provider: "google" | "apple" }) {
  const state = useSearchParams().get("state") ?? "";
  const [people, show] = useState<Person[] | null>(null);
  const [person, choose] = useState<Person | null>(null);
  const [hide, hideEmail] = useState(false);
  const [trouble, fail] = useState<string | null>(null);
  const google = provider === "google";
  useEffect(() => {
    loadPeople(provider).then(show, () =>
      fail("Демо-вход выключен. Включи его: VAXE_DEMO=1."),
    );
  }, [provider]);
  function go(account: string | null) {
    consent(provider, { state, account, hideEmail: hide }).then(
      (url) => window.location.replace(url),
      () => fail("Вход устарел. Вернись на сайт и начни ещё раз."),
    );
  }
  const name = google ? "Google" : "Apple";
  return (
    <main className={"idp " + provider}>
      <p className="idp-demo">
        Демо. Это не настоящий {name}: пароль не нужен, аккаунты вымышлены.
      </p>
      <section>
        {google ? (
          <span className="idp-top">
            <GoogleMark /> Войти через Google
          </span>
        ) : (
          <AppleMark />
        )}
        {trouble ? (
          <>
            <h1>Не получилось</h1>
            <p role="alert">{trouble}</p>
            <Link href="/">Вернуться в vaxe</Link>
          </>
        ) : !people ? (
          <p role="status">Загружаем…</p>
        ) : !person ? (
          <>
            <h1>{google ? "Выберите аккаунт" : "Вход с аккаунтом Apple"}</h1>
            <p>
              {google ? (
                <>
                  для перехода в приложение <b>vaxe</b>
                </>
              ) : (
                <>Используйте аккаунт Apple, чтобы войти в «vaxe».</>
              )}
            </p>
            <ul>
              {people.map((one) => (
                <li key={one.id}>
                  <button onClick={() => choose(one)}>
                    <Face name={one.name} />
                    <span>
                      <b>{one.name}</b>
                      <small>{one.email}</small>
                    </span>
                    {!google && <ChevronRight />}
                  </button>
                </li>
              ))}
              <li>
                <button onClick={() => go(null)}>
                  <CircleUserRound />
                  <span>
                    <b>
                      {google
                        ? "Сменить аккаунт"
                        : "Использовать другой аккаунт"}
                    </b>
                    <small>Демо создаст нового человека</small>
                  </span>
                </button>
              </li>
            </ul>
          </>
        ) : (
          <>
            <h1>{google ? "Вход в сервис «vaxe»" : "Вход в «vaxe»"}</h1>
            <div className="idp-person">
              <Face name={person.name} />
              <span>
                <b>{person.name}</b>
                <small>{person.email}</small>
              </span>
            </div>
            {google ? (
              <p>
                Google предоставит приложению vaxe доступ к этим данным: имя и
                адрес электронной почты.
              </p>
            ) : (
              <fieldset>
                <legend>Электронная почта</legend>
                <label>
                  <input
                    type="radio"
                    name="email"
                    checked={!hide}
                    onChange={() => hideEmail(false)}
                  />
                  <span>
                    <b>Поделиться почтой</b>
                    <small>{person.email}</small>
                  </span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="email"
                    checked={hide}
                    onChange={() => hideEmail(true)}
                  />
                  <span>
                    <b>Скрыть почту</b>
                    <small>Письма придут через адрес Apple</small>
                  </span>
                </label>
              </fieldset>
            )}
            <div className="idp-actions">
              <button onClick={() => choose(null)}>
                {google ? "Отмена" : "Назад"}
              </button>
              <button className="go" onClick={() => go(person.id)}>
                Продолжить
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
