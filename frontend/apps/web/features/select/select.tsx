"use client";
import "./select.css";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Check, ChevronDown } from "lucide-react";
import { jump, match, type Option } from "./match";
import { place } from "./place";

export type { Option } from "./match";

/** A pause after which the next letter starts a new word. */
const pause = 700;

/**
 * The only list of the product to pick one option from. The colours and the size
 * come from the custom properties in select.css, a screen changes only them.
 */
export function Select<T extends string | number>({
  label,
  bare,
  options,
  value,
  onChange,
  placeholder = "",
  search,
  shown,
  icon,
  disabled,
  className = "",
}: {
  label: string;
  /** The label is only heard: the place of the field explains it. */
  bare?: boolean;
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  placeholder?: string;
  /** Lets people type and says this when nothing fits. */
  search?: string;
  /** A short form of the value for a narrow field. */
  shown?: string;
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const field = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLUListElement>(null);
  const letters = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [active, activate] = useState(0);
  const found = query === null ? options : match(options, query);
  const chosen = options.find((option) => option.value === value);
  const text = chosen
    ? [chosen.label, chosen.detail].filter(Boolean).join(" · ")
    : "";

  useLayoutEffect(() => {
    const [at, box, list] = [field.current, panel.current, rows.current];
    if (!open || !at || !box || !list) return;
    // The top layer: neither a dialog nor a card with cut corners hides the list.
    box.showPopover?.();
    const update = () => place(at, box, list);
    const scrolled = (event: Event) => {
      if (event.target !== list) update();
    };
    update();
    reveal(list, list.querySelector('[data-active="true"]'));
    window.addEventListener("scroll", scrolled, true);
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [open]);

  function show() {
    // Safari does not focus a pressed button, and the keys go to the focus.
    field.current?.focus();
    if (open) return;
    activate(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    setQuery(null);
    setOpen(true);
  }
  function close() {
    setOpen(false);
    setQuery(null);
  }
  function choose(option: Option<T> | undefined) {
    if (!option) return;
    close();
    if (option.value !== value) onChange(option.value);
  }
  function move(to: number) {
    const next = Math.max(0, Math.min(found.length - 1, to));
    activate(next);
    const list = rows.current;
    if (list) reveal(list, list.querySelectorAll('[role="option"]')[next]);
  }
  function type(event: KeyboardEvent) {
    const last = letters.current;
    const fresh = event.timeStamp - last.at < pause;
    // A space inside a word is a letter, a space alone picks the option.
    if (event.key === " " && !(fresh && last.text)) return false;
    const typed = (fresh ? last.text : "") + event.key;
    const same = [...typed].every((letter) => letter === typed[0]);
    letters.current = { text: typed, at: event.timeStamp };
    const from = open
      ? active
      : options.findIndex((option) => option.value === value);
    const at = jump(options, same ? event.key : typed, from);
    show();
    if (at >= 0) move(at);
    return true;
  }
  function keys(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    const { key } = event;
    const letter =
      key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (letter && !search && type(event)) return event.preventDefault();
    if (
      key === "Tab" ||
      (search && (letter || key === "Home" || key === "End"))
    )
      return;
    if (key === "Escape" && open) {
      // Closes the list, not the dialog around it.
      event.stopPropagation();
      event.preventDefault();
      return close();
    }
    const steps: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      PageDown: active + 6,
      PageUp: active - 6,
      Home: 0,
      End: found.length - 1,
    };
    const to = steps[key];
    if (to === undefined && key !== "Enter" && key !== " ") return;
    event.preventDefault();
    if (!open) show();
    else if (to === undefined) choose(found[active]);
    else move(to);
  }

  const shared = {
    id,
    className: "select-field",
    role: "combobox",
    disabled,
    "aria-label": bare ? label : undefined,
    "aria-haspopup": "listbox" as const,
    "aria-expanded": open,
    "aria-controls": open ? id + "list" : undefined,
    "aria-activedescendant":
      open && found[active] ? id + "-" + active : undefined,
    onKeyDown: keys,
  };
  return (
    <div className={("select " + className).trim()} onBlur={close}>
      {!bare && (
        <label className="select-label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="select-box" data-icon={!!icon || undefined}>
        {icon}
        {search ? (
          <input
            {...shared}
            ref={(element) => {
              field.current = element;
            }}
            type="text"
            autoComplete="off"
            spellCheck={false}
            aria-autocomplete="list"
            placeholder={placeholder}
            value={query ?? text}
            onClick={(event) => {
              if (!open) event.currentTarget.select();
              show();
            }}
            onChange={(event) => {
              show();
              setQuery(event.target.value);
              activate(0);
              rows.current?.scrollTo(0, 0);
            }}
          />
        ) : (
          <button
            {...shared}
            ref={(element) => {
              field.current = element;
            }}
            type="button"
            data-empty={!chosen || undefined}
            onClick={() => (open ? close() : show())}
          >
            {shown ? (
              <>
                <span aria-hidden="true">{shown}</span>
                <span className="select-heard">{text}</span>
              </>
            ) : (
              <span className="select-value">{text || placeholder}</span>
            )}
          </button>
        )}
        <ChevronDown className="select-arrow" aria-hidden="true" />
        {open && (
          <div
            ref={panel}
            className="select-panel"
            popover="manual"
            // The field keeps the focus, so the list does not close before the click.
            onMouseDown={(event) => event.preventDefault()}
          >
            <ul
              ref={rows}
              id={id + "list"}
              role="listbox"
              aria-label={label}
              // Scrolls, but the focus belongs to the field.
              tabIndex={-1}
            >
              {found.map((option, i) => (
                <li
                  key={option.value}
                  id={id + "-" + i}
                  role="option"
                  lang={option.lang}
                  aria-selected={option.value === value}
                  data-active={i === active}
                  onPointerMove={() => {
                    if (i !== active) activate(i);
                  }}
                  onClick={() => {
                    choose(option);
                    // The keyboard of a phone leaves and shows the result.
                    if (search) field.current?.blur();
                  }}
                >
                  <span>{option.label}</span>
                  {option.detail && (
                    <span className="select-detail">{option.detail}</span>
                  )}
                  <Check aria-hidden="true" />
                </li>
              ))}
            </ul>
            {search && (
              <div className="select-none" role="status">
                {found.length ? "" : search}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Scrolls only the list: scrollIntoView would move the page as well. */
function reveal(list: HTMLElement, option: Element | null | undefined) {
  if (!(option instanceof HTMLElement)) return;
  const top = option.offsetTop - 6;
  const bottom = option.offsetTop + option.offsetHeight + 6;
  if (top < list.scrollTop) list.scrollTop = top;
  else if (bottom > list.scrollTop + list.clientHeight)
    list.scrollTop = bottom - list.clientHeight;
}
