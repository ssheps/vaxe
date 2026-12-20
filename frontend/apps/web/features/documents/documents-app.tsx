"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import type { Filter } from "./api";
import { Editor } from "./editor";
import { ancestors, buildTree, type Content, type Details } from "./model";
import { SignIn } from "./sign-in";
import { Tree } from "./tree";
import { useDocument, useLibrary, type Library } from "./use-library";
import { Viewer } from "./viewer";

type Draft = { document?: Details; initial: Content };

const emptyFilter: Filter = { q: "", tag: "", archived: false };

function blank(parentId: string | null): Content {
  return {
    parentId,
    slug: "",
    title: "",
    body: "",
    type: "page",
    status: "draft",
    tags: [],
    position: 0,
  };
}

export function DocumentsApp() {
  const selected = useSearchParams().get("id") ?? "";
  const [filter, setFilter] = useState(emptyFilter);
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState<Draft>();
  const dirty = useRef(false);
  const library = useLibrary(useDeferredValue(filter), revision);
  const [known, setKnown] = useState<Library>();
  if (library.status === "ready" && library.data !== known)
    setKnown(library.data);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  function leaveEditor() {
    if (dirty.current && !window.confirm("Закрыть без сохранения?"))
      return false;
    dirty.current = false;
    setDraft(undefined);
    return true;
  }
  function show(id: string) {
    window.history.pushState(null, "", `?id=${id}`);
  }
  function reload() {
    setRevision((current) => current + 1);
  }
  function write(next: Draft) {
    if (leaveEditor()) setDraft(next);
  }

  // An expired session must not discard the text that is being edited.
  if (library.status === "locked" && !draft)
    return (
      <main>
        <SignIn done={reload} />
      </main>
    );
  if (library.status === "disabled")
    return (
      <main className="docs-notice">
        <h1>vaxe-doc выключен</h1>
        <p>Чтобы включить его на локальном стенде, выполните make docs-init.</p>
      </main>
    );
  if (!known)
    return (
      <main className="docs-notice">
        {library.status === "error" ? (
          <>
            <p role="alert">Не удалось загрузить документы.</p>
            <button className="docs-primary" onClick={reload}>
              Повторить
            </button>
          </>
        ) : (
          <p role="status">Загружаем документы…</p>
        )}
      </main>
    );

  const filtered = Boolean(filter.q || filter.tag || filter.archived);
  return (
    <div className="docs-layout">
      <nav aria-label="Документы">
        <div className="docs-brand">
          <strong>vaxe-doc</strong>
          <button
            className="docs-button"
            onClick={() => write({ initial: blank(null) })}
          >
            Создать
          </button>
        </div>
        <input
          type="search"
          aria-label="Поиск по документам"
          placeholder="Поиск"
          maxLength={200}
          value={filter.q}
          onChange={(event) => setFilter({ ...filter, q: event.target.value })}
        />
        <select
          aria-label="Тег"
          value={filter.tag}
          onChange={(event) =>
            setFilter({ ...filter, tag: event.target.value })
          }
        >
          <option value="">Все теги</option>
          {known.tags.map(({ code, documents }) => (
            <option key={code} value={code}>
              {code} ({documents})
            </option>
          ))}
        </select>
        <label className="docs-check">
          <input
            type="checkbox"
            checked={filter.archived}
            onChange={(event) =>
              setFilter({ ...filter, archived: event.target.checked })
            }
          />
          Архив
        </label>
        {library.status === "error" && (
          <p role="alert">
            Список не обновился. <button onClick={reload}>Повторить</button>
          </p>
        )}
        {known.found.length ? (
          <Tree
            nodes={buildTree(known.found)}
            selected={selected}
            open={(id) => {
              if (leaveEditor()) show(id);
            }}
          />
        ) : (
          <p className="docs-empty">
            {filtered ? "Ничего не найдено." : "Документов пока нет."}
          </p>
        )}
      </nav>
      <main>
        {draft ? (
          <Editor
            key={draft.document?.id ?? "new"}
            {...draft}
            documents={known.all}
            touched={() => (dirty.current = true)}
            saved={(id) => {
              dirty.current = false;
              setDraft(undefined);
              show(id);
              reload();
            }}
            cancel={leaveEditor}
          />
        ) : selected ? (
          <Selected
            id={selected}
            revision={revision}
            library={known}
            write={write}
            reload={reload}
          />
        ) : (
          <p className="docs-empty">Выберите документ или создайте новый.</p>
        )}
      </main>
    </div>
  );
}

function Selected(props: {
  id: string;
  revision: number;
  library: Library;
  write: (draft: Draft) => void;
  reload: () => void;
}) {
  const { id, library, write, reload } = props;
  const document = useDocument(id, props.revision);
  if (document.status === "loading") return <p role="status">Загружаем…</p>;
  if (document.status !== "ready")
    return (
      <div>
        <p role="alert">
          {document.status === "error"
            ? "Не удалось загрузить документ."
            : "Документ не найден."}
        </p>
        <button className="docs-button" onClick={reload}>
          Повторить
        </button>
      </div>
    );
  const { data } = document;
  return (
    <Viewer
      key={`${data.id}:${data.version}`}
      document={data}
      path={ancestors(library.all, data.id)}
      addChild={() => write({ initial: blank(data.id) })}
      changed={reload}
      edit={(snapshot) => {
        // An old version returns its text and labels. The place in the tree stays.
        const { title, body, type, status, tags } = snapshot ?? data;
        const { slug, parentId, position } = data;
        write({
          document: data,
          initial: {
            title,
            body,
            type,
            status,
            tags,
            slug,
            parentId,
            position,
          },
        });
      }}
    />
  );
}
