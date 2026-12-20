import { useState } from "react";
import { getRevision, listRevisions } from "./api";
import type { Revision, Snapshot } from "./model";
import { explain, formatTime } from "./text";

type Props = {
  id: string;
  current: number;
  restore?: (snapshot: Snapshot) => void;
};

export function History({ id, current, restore }: Props) {
  const [items, setItems] = useState<Revision[]>();
  const [shown, setShown] = useState<Snapshot>();
  const [error, setError] = useState("");
  async function attempt(action: () => Promise<void>) {
    setError("");
    try {
      await action();
    } catch (reason) {
      setError(explain(reason));
    }
  }
  return (
    <details
      className="docs-history"
      onToggle={(event) => {
        if (event.currentTarget.open && !items)
          void attempt(async () => setItems(await listRevisions(id)));
      }}
    >
      <summary>История версий</summary>
      {error && <p role="alert">{error}</p>}
      <ol>
        {items?.map((item) => (
          <li key={item.version}>
            <button
              onClick={() =>
                void attempt(async () =>
                  setShown(await getRevision(id, item.version)),
                )
              }
            >
              Версия {item.version}
            </button>{" "}
            {item.title} · {formatTime(item.createdAt)}
            {item.archived && " · в архиве"}
          </li>
        ))}
      </ol>
      {shown && (
        <section aria-label={`Версия ${shown.version}`}>
          <pre>{shown.body || "Пустой текст"}</pre>
          {restore && shown.version !== current && (
            <button className="docs-button" onClick={() => restore(shown)}>
              Открыть версию {shown.version} в редакторе
            </button>
          )}
        </section>
      )}
    </details>
  );
}
