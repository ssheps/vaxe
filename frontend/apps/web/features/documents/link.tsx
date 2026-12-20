import { createContext, useContext, type ReactNode } from "react";

/** Opens a document without reloading the page. */
export const OpenDocument = createContext<(id: string) => void>(() => {});

type Props = {
  id: string;
  children: ReactNode;
  current?: boolean;
  status?: string;
};

export function DocumentLink({ id, children, current, status }: Props) {
  const open = useContext(OpenDocument);
  return (
    <a
      href={`?id=${id}`}
      aria-current={current ? "page" : undefined}
      data-status={status}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        open(id);
      }}
    >
      {children}
    </a>
  );
}
