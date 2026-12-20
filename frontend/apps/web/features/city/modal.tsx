import { useLanguage } from "../../i18n/language";
import { useRef, useLayoutEffect, type ReactNode } from "react";
import { X } from "lucide-react";

export function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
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
      aria-labelledby="modal-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet">
        <button className="circle dismiss" aria-label={t.close} onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
