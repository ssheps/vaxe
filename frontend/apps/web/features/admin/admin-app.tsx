"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { getCityConfig, listCities } from "./api";
import { ConfigView } from "./config-view";
import { SignIn } from "./sign-in";
import { useRemote } from "./use-remote";

export function AdminApp() {
  const chosen = useSearchParams().get("city");
  const [revision, setRevision] = useState(0);
  const reload = () => setRevision((n) => n + 1);
  const cities = useRemote(listCities, revision);

  if (cities.status === "locked") return <SignIn done={reload} />;
  if (cities.status !== "ready")
    return (
      <main className="admin-notice">
        {cities.status === "loading" ? (
          <p role="status">Загружаем города…</p>
        ) : cities.status === "missing" ? (
          <>
            <h1>Админка выключена</h1>
            <p>Чтобы включить её, задайте ADMIN_KEY в backend/.env.local.</p>
          </>
        ) : (
          <Failure text="Не удалось загрузить города." retry={reload} />
        )}
      </main>
    );
  // Without a choice open the first city that has something to look at.
  const slug =
    chosen ?? (cities.data.find((c) => c.version) ?? cities.data[0])?.slug;
  return (
    <div className="admin-layout">
      <header className="admin-side">
        <strong>Админка vaxe</strong>
        <nav aria-label="Города">
          <ul>
            {cities.data.map((city) => (
              <li key={city.slug}>
                <Link
                  href={"?city=" + city.slug}
                  aria-current={city.slug === slug ? "page" : undefined}
                >
                  {city.name}
                  <small>
                    {city.version ? "версия " + city.version : "нет конфига"}
                    {!city.open && " · закрыт"}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a className="admin-docs" href="/admin/docs">
          vaxe-doc
        </a>
      </header>
      <main>
        {slug ? (
          <SelectedCity
            key={slug}
            slug={slug}
            revision={revision}
            reload={reload}
          />
        ) : (
          <p>В справочнике пока нет городов.</p>
        )}
      </main>
    </div>
  );
}

function SelectedCity(props: {
  slug: string;
  revision: number;
  reload: () => void;
}) {
  const { slug, revision, reload } = props;
  const load = useCallback(
    (signal: AbortSignal) => getCityConfig(slug, signal),
    [slug],
  );
  const city = useRemote(load, revision);
  if (city.status === "ready")
    return <ConfigView city={city.data} reload={reload} />;
  if (city.status === "loading") return <p role="status">Загружаем конфиг…</p>;
  if (city.status === "missing") return <p role="alert">Такого города нет.</p>;
  return <Failure text="Не удалось загрузить конфиг." retry={reload} />;
}

function Failure({ text, retry }: { text: string; retry: () => void }) {
  return (
    <>
      <p role="alert">{text}</p>
      <button className="admin-primary" onClick={retry}>
        Повторить
      </button>
    </>
  );
}
