"use client";
import "./demo.css";
import { useCallback, useEffect, useState } from "react";
import { FlaskConical, X } from "lucide-react";
import { loadLetters, rewind, type Letter } from "../events/api";
import { useMe } from "../events/use-me";

/** What a real person would see in the mail, and a way to skip a day. Internal, in Russian only. */
export function DemoTray() {
  const { me } = useMe();
  return me?.demo ? <Tray /> : null;
}

function Tray() {
  const { me, leave, refresh } = useMe();
  const [open, show] = useState(false);
  const [letters, keep] = useState<Letter[]>([]);
  const [seen, read] = useState<number | null>(null);
  const [note, tell] = useState("");
  const load = useCallback(async () => {
    try {
      const found = await loadLetters();
      keep(found);
      read((old) => old ?? found.length);
    } catch {
      // The next turn asks again.
    }
  }, []);
  useEffect(() => {
    const look = () => {
      if (!document.hidden) void load();
    };
    look();
    const timer = setInterval(look, 5000);
    return () => clearInterval(timer);
  }, [load]);
  const fresh = open
    ? 0
    : Math.max(0, letters.length - (seen ?? letters.length));
  const account = me?.account;
  return (
    <aside className="demo" lang="ru" aria-label="Демо">
      <button
        className="demo-toggle"
        aria-expanded={open}
        aria-label={"Демо" + (fresh ? ", новых писем: " + fresh : "")}
        onClick={() => {
          show(!open);
          read(letters.length);
        }}
      >
        {open ? <X /> : <FlaskConical />}
        <span>Демо</span>
        {fresh > 0 && <b>{fresh}</b>}
      </button>
      {open && (
        <div className="demo-body">
          <p>
            {account
              ? `Ты вошёл как ${account.name ?? "человек без имени"}, ${account.email}`
              : "Ты гость. Google и Apple здесь не настоящие и дадут каждому браузеру своего человека."}
          </p>
          {account && (
            <button onClick={() => void leave()}>Выйти из аккаунта</button>
          )}
          {account?.busyWith && (
            <button
              onClick={() => {
                rewind(account.busyWith ?? "").then(
                  () => {
                    tell(
                      "Готово: встреча была вчера, участники получили письмо.",
                    );
                    void refresh();
                    void load();
                  },
                  () => tell("Перемотать не получилось."),
                );
              }}
            >
              Перемотать моё событие во вчера
            </button>
          )}
          <p role="status">{note}</p>
          <h2>Письма этого браузера</h2>
          {letters.length ? (
            <ul>
              {letters.map((letter) => (
                <li key={letter.id}>
                  <small>{letter.email}</small>
                  <strong>{letter.subject}</strong>
                  <span>{letter.body}</span>
                  {letter.eventId && (
                    <a href={"/events/" + letter.eventId}>Открыть событие</a>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>Писем пока нет.</p>
          )}
        </div>
      )}
    </aside>
  );
}
