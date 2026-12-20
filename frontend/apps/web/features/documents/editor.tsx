import { useState, type FormEvent } from "react";
import { createDocument, updateDocument } from "./api";
import {
  parentOptions,
  parseTagInput,
  statuses,
  suggestSlug,
  type Content,
  type Details,
  type Summary,
} from "./model";
import { explain, statusNames, typeNames } from "./text";

type Props = {
  /** Missing for a new document. */
  document?: Details;
  initial: Content;
  documents: Summary[];
  touched: () => void;
  saved: (id: string) => void;
  cancel: () => void;
};

export function Editor(props: Props) {
  const { document, initial, documents } = props;
  const [content, setContent] = useState(initial);
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [ownSlug, setOwnSlug] = useState(Boolean(initial.slug));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const types = new Set([...Object.keys(typeNames), initial.type]);

  function change(fields: Partial<Content>) {
    setContent((current) => ({ ...current, ...fields }));
    props.touched();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const next = { ...content, tags: parseTagInput(tags) };
    try {
      const { id } = document
        ? await updateDocument(document.id, document.version, next)
        : await createDocument(next);
      props.saved(id);
    } catch (reason) {
      setError(explain(reason));
      setBusy(false);
    }
  }
  return (
    <form className="docs-editor" onSubmit={submit}>
      <h1>{document ? "Изменить документ" : "Новый документ"}</h1>
      <label>
        Название
        <input
          required
          autoFocus
          maxLength={200}
          value={content.title}
          onChange={({ target: { value } }) =>
            change({
              title: value,
              ...(ownSlug ? {} : { slug: suggestSlug(value) }),
            })
          }
        />
      </label>
      <div className="docs-fields">
        <label>
          Адрес
          <input
            required
            maxLength={120}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Латинские буквы, цифры и дефисы"
            value={content.slug}
            onChange={({ target: { value } }) => {
              setOwnSlug(Boolean(value));
              change({ slug: value });
            }}
          />
        </label>
        <label>
          Раздел
          <select
            value={content.parentId ?? ""}
            onChange={({ target: { value } }) =>
              change({ parentId: value || null })
            }
          >
            <option value="">Верхний уровень</option>
            {parentOptions(documents, document?.id).map((option) => (
              <option key={option.id} value={option.id}>
                {"\u2003".repeat(option.depth) + option.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Тип
          <select
            value={content.type}
            onChange={({ target: { value } }) => change({ type: value })}
          >
            {[...types].map((type) => (
              <option key={type} value={type}>
                {typeNames[type] ?? type}
              </option>
            ))}
          </select>
        </label>
        <label>
          Статус
          <select
            value={content.status}
            onChange={({ target: { value } }) => {
              const status = statuses.find((known) => known === value);
              if (status) change({ status });
            }}
          >
            {statuses.map((status) => (
              <option key={status} value={status}>
                {statusNames[status]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Теги через запятую
          <input
            value={tags}
            onChange={({ target: { value } }) => {
              setTags(value);
              props.touched();
            }}
          />
        </label>
        <label>
          Порядок
          <input
            type="number"
            required
            min={0}
            max={1000000}
            value={content.position}
            onChange={({ target: { valueAsNumber } }) =>
              change({ position: valueAsNumber || 0 })
            }
          />
        </label>
      </div>
      <label>
        Текст в Markdown
        <textarea
          rows={22}
          maxLength={200000}
          value={content.body}
          onChange={({ target: { value } }) => change({ body: value })}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="docs-actions">
        <button className="docs-primary" disabled={busy}>
          Сохранить
        </button>
        <button type="button" className="docs-button" onClick={props.cancel}>
          Отмена
        </button>
      </div>
    </form>
  );
}
