"use client";
import "./debug.css";
import { useState, type ReactNode } from "react";
import { Bug, X } from "lucide-react";
import { clockText, type Phase } from "../city/sun-model";
import { DebugContext, real, type Debug } from "./debug";
import { forget } from "./forget";

const phases: Record<Phase, string> = {
  night: "Ночь",
  predawn: "Перед рассветом",
  sunrise: "Рассвет",
  day: "День",
  late: "До заката",
  golden: "Закат",
  evening: "Вечер",
};
const suns: Record<Debug["sun"], string> = {
  real: "Как есть",
  none: "Нет данных",
  polar_day: "Полярный день",
  polar_night: "Полярная ночь",
};
const feeds: Record<Debug["feed"], string> = {
  real: "Как есть",
  loading: "Загрузка",
  empty: "Пусто",
  error: "Ошибка",
};

/**
 * An internal tool, in Russian only. The server sends it when VAXE_DEBUG=1.
 * A reload brings the real state back.
 */
export function DebugPanel({ children }: { children: ReactNode }) {
  const [debug, set] = useState(real);
  const [open, show] = useState(false);
  const { clock } = debug;
  const change = (next: Partial<Debug>) => set({ ...debug, ...next });
  const changed =
    clock !== null || debug.sun !== "real" || debug.feed !== "real";
  return (
    <DebugContext.Provider value={debug}>
      {children}
      <aside
        className="debug"
        lang="ru"
        aria-label="Отладка"
        onKeyDown={(e) => {
          if (e.key === "Escape") show(false);
        }}
      >
        <button
          className="debug-toggle"
          aria-expanded={open}
          aria-label={
            "Панель отладки" + (changed ? ": состояние подменено" : "")
          }
          data-changed={changed || undefined}
          onClick={() => show(!open)}
        >
          {open ? <X /> : <Bug />}
        </button>
        {open && (
          <div className="debug-body">
            <Choice
              title="Время суток"
              options={phases}
              value={typeof clock === "string" ? clock : null}
              // Without a sunrise the city has no parts of the day.
              disabled={debug.sun !== "real"}
              pick={(phase) => change({ clock: phase })}
            />
            <label>
              Точное время{" "}
              <output>
                {typeof clock === "number" ? clockText(clock) : "—"}
              </output>
              <input
                type="range"
                data-off={typeof clock !== "number" || undefined}
                max={1439}
                value={typeof clock === "number" ? clock : 720}
                aria-valuetext={
                  typeof clock === "number" ? clockText(clock) : "не выбрано"
                }
                onChange={(e) => change({ clock: Number(e.target.value) })}
              />
            </label>
            <Choice
              title="Солнце"
              options={suns}
              value={debug.sun}
              pick={(sun) => change({ sun, clock: null })}
            />
            <Choice
              title="Лента города"
              options={feeds}
              value={debug.feed}
              pick={(feed) => change({ feed })}
            />
            <div className="debug-end">
              <button onClick={() => set(real)}>Вернуть как есть</button>
              <button onClick={forget}>Забыть меня</button>
            </div>
            <small>
              «Забыть меня» удалит из этого браузера город, событие, планы и
              закладки vaxe.
            </small>
          </div>
        )}
      </aside>
    </DebugContext.Provider>
  );
}

function Choice<T extends string>({
  title,
  options,
  value,
  disabled = false,
  pick,
}: {
  title: string;
  options: Record<T, string>;
  value: T | null;
  disabled?: boolean;
  pick: (value: T) => void;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend>{title}</legend>
      {(Object.keys(options) as T[]).map((key) => (
        <button
          key={key}
          aria-pressed={value === key}
          onClick={() => pick(key)}
        >
          {options[key]}
        </button>
      ))}
    </fieldset>
  );
}
