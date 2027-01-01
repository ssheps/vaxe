"use client";
import "./debug.css";
import { useState, type ReactNode } from "react";
import { Bug, X } from "lucide-react";
import { useLocalState } from "../use-local-state";
import { clockText, type Phase } from "../city/sun-model";
import { DebugContext, real, type Debug } from "./debug";
import { keptSpotKey, pack, parseKeptSpot, unpack } from "./kept-spot";
import { SpotPicker } from "./spot-picker";

const phases: Record<Phase, string> = {
  night: "Ночь",
  predawn: "Перед рассветом",
  sunrise: "Рассвет",
  day: "День",
  late: "До заката",
  golden: "Закат",
  evening: "Вечер",
};

/**
 * An internal tool, in Russian only. The server sends it when VAXE_DEBUG=1.
 * A reload brings the real state back, except for a place asked to be remembered.
 */
export function DebugPanel({ children }: { children: ReactNode }) {
  const [played, set] = useState(real);
  const { value: kept, save } = useLocalState(keptSpotKey, null, parseKeptSpot);
  const debug = kept ? { ...played, ...unpack(kept) } : played;
  const [open, show] = useState(false);
  const { clock } = debug;
  const change = (next: Partial<Debug>) => {
    const changed = { ...debug, ...next };
    set(changed);
    if (kept) save(pack(changed));
  };
  const changed = clock !== null || debug.spot !== null;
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
            <SpotPicker
              debug={debug}
              change={change}
              kept={kept !== null}
              keep={(on) => {
                // The place stays on the screen when it is not remembered any more.
                set(debug);
                save(on ? pack(debug) : null);
              }}
            />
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
  pick,
}: {
  title: string;
  options: Record<T, string>;
  value: T | null;
  pick: (value: T) => void;
}) {
  return (
    <fieldset>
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
