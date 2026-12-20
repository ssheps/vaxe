import type { Node } from "./model";

type Props = { nodes: Node[]; selected: string; open: (id: string) => void };

export function Tree({ nodes, selected, open }: Props) {
  return (
    <ul>
      {nodes.map(({ document, children }) => (
        <li key={document.id}>
          <a
            href={`?id=${document.id}`}
            aria-current={document.id === selected ? "page" : undefined}
            data-status={document.status}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              open(document.id);
            }}
          >
            {document.title}
          </a>
          {children.length > 0 && (
            <Tree nodes={children} selected={selected} open={open} />
          )}
        </li>
      ))}
    </ul>
  );
}
