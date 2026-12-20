"use client";

import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import type { Filter } from "./api";
import { Editor } from "./editor";
import { OpenDocument } from "./link";
import { ancestors, buildTree, type Content, type Details } from "./model";
import { SignIn } from "./sign-in";
import { Tree } from "./tree";
import { useDocument, useLibrary, type Library } from "./use-library";
import { useNarrow } from "./use-narrow";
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

  // The side menu is open on a wide screen and closed on a narrow one.
  const narrow = useNarrow();
  const [hidden, setHidden] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const menu = narrow ? drawer : !hidden;

  // A newly opened or moved document unfolds its branch. Other branches stay as they were.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [revealed, setRevealed] = useState("");
  const current = known?.all.find(({ id }) => id === selected);
  const place = current ? `${current.id}:${current.parentId}` : "";
  if (known && current && place !== revealed) {
    const path = ancestors(known.all, current.id);
    setRevealed(place);
    setOpened(new Set([...opened, current.id, ...path.map(({ id }) => id)]));
  }
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    nav.current
      ?.querySelector("[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  }, [revealed, menu]);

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
    window.scrollTo(0, 0);
    setDrawer(false);
  }
  function open(id: string) {
    if (leaveEditor()) show(id);
  }
  function toggle(id: string) {
    const next = new Set(opened);
    if (!next.delete(id)) next.add(id);
    setOpened(next);
  }
  function reload() {
    setRevision((current) => current + 1);
  }
  function write(next: Draft) {
    if (!leaveEditor()) return;
    setDraft(next);
    setDrawer(false);
    window.scrollTo(0, 0);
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
    <OpenDocument value={open}>
      <div className="docs-layout" data-menu={menu ? "open" : "closed"}>
        <div className="docs-side">
          <header className="docs-brand">
            <button
              className="docs-menu"
              aria-label="Меню"
              aria-expanded={menu}
              aria-controls="docs-nav"
              title={menu ? "Скрыть меню" : "Показать меню"}
              onClick={() => (narrow ? setDrawer(!menu) : setHidden(menu))}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 5h14M3 10h14M3 15h14" />
              </svg>
            </button>
            <strong>vaxe-doc</strong>
            <button
              className="docs-button"
              onClick={() => write({ initial: blank(null) })}
            >
              Создать
            </button>
          </header>
          <nav id="docs-nav" aria-label="Документы" ref={nav} hidden={!menu}>
            <input
              type="search"
              aria-label="Поиск по документам"
              placeholder="Поиск"
              maxLength={200}
              value={filter.q}
              onChange={(event) =>
                setFilter({ ...filter, q: event.target.value })
              }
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
            <div className="docs-tree">
              {known.found.length ? (
                <Tree
                  nodes={buildTree(known.found)}
                  selected={selected}
                  opened={filtered ? undefined : opened}
                  toggle={toggle}
                />
              ) : (
                <p className="docs-empty">
                  {filtered ? "Ничего не найдено." : "Документов пока нет."}
                </p>
              )}
            </div>
          </nav>
        </div>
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
    </OpenDocument>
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
