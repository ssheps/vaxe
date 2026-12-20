import { useState } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { setArchived } from "./api";
import { History } from "./history";
import { DocumentLink } from "./link";
import type { Details, Snapshot, Summary } from "./model";
import { explain, formatTime, statusNames, typeNames } from "./text";

// Wide content scrolls inside its own box, which must be reachable by keyboard.
const components: Components = {
  table: ({ children }) => (
    <div className="docs-scroll" role="group" aria-label="Таблица" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
  a: ({ href = "", children }) =>
    href.startsWith("?id=") ? (
      <DocumentLink id={href.slice(4)}>{children}</DocumentLink>
    ) : (
      <a href={href}>{children}</a>
    ),
  pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
};

type Props = {
  document: Details;
  path: Summary[];
  edit: (snapshot?: Snapshot) => void;
  addChild: () => void;
  changed: () => void;
};

export function Viewer({ document, path, edit, addChild, changed }: Props) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function toggleArchive() {
    setBusy(true);
    setError("");
    try {
      await setArchived(document);
      changed();
    } catch (reason) {
      setError(explain(reason));
      setBusy(false);
    }
  }
  return (
    <article>
      <p className="docs-path">
        {path.map(({ id, title }) => (
          <span key={id}>
            <DocumentLink id={id}>{title}</DocumentLink> /{" "}
          </span>
        ))}
        {document.slug}
      </p>
      <h1>{document.title}</h1>
      <p className="docs-meta">
        <span data-status={document.status}>
          {statusNames[document.status]}
        </span>
        <span>{typeNames[document.type] ?? document.type}</span>
        {document.tags.map((tag) => (
          <span key={tag}>#{tag}</span>
        ))}
        <span>
          Версия {document.version}, {formatTime(document.updatedAt)}
        </span>
      </p>
      <div className="docs-actions">
        {!document.archivedAt && (
          <>
            <button className="docs-primary" onClick={() => edit()}>
              Изменить
            </button>
            <button className="docs-button" onClick={addChild}>
              Добавить вложенный
            </button>
          </>
        )}
        <button className="docs-button" disabled={busy} onClick={toggleArchive}>
          {document.archivedAt ? "Восстановить" : "В архив"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="docs-body">
        {document.body ? (
          <Markdown remarkPlugins={[remarkGfm]} components={components}>
            {document.body}
          </Markdown>
        ) : (
          <p className="docs-empty">Текста пока нет.</p>
        )}
      </div>
      <History
        key={document.version}
        id={document.id}
        current={document.version}
        {...(document.archivedAt ? {} : { restore: edit })}
      />
    </article>
  );
}
