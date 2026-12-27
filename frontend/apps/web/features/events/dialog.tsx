import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { DemoTray } from "../demo/tray";

/** Fills the screen on a phone. */
export function EventDialog({
  label,
  size,
  close,
  children,
}: {
  label: string;
  size: "form" | "post" | "step";
  close: () => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="ev-dialog"
      data-size={size}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="ev-frame">
        <button className="ev-close" aria-label={t.close} onClick={close}>
          <X />
        </button>
        {children}
      </div>
      {/* A dialog closes the page under it, and the demo letters with a code too. */}
      <DemoTray />
    </dialog>
  );
}

/** The heading of a step takes the focus, so a screen reader hears what has changed. */
export function StepTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.closest(".ev-dialog")?.scrollTo(0, 0);
  }, []);
  return (
    <h2 ref={ref} tabIndex={-1} className="ev-title">
      {children}
    </h2>
  );
}

export function Trouble({ id, text }: { id?: string; text: string | null }) {
  return (
    <p id={id} className="ev-error" role="alert">
      {text}
    </p>
  );
}
