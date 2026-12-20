import { DocumentLink } from "./link";
import type { Node } from "./model";

type Props = {
  nodes: Node[];
  selected: string;
  /** Missing while searching: every match is shown and nothing folds. */
  opened?: ReadonlySet<string> | undefined;
  toggle: (id: string) => void;
};

export function Tree({ nodes, selected, opened, toggle }: Props) {
  return (
    <ul>
      {nodes.map(({ document: { id, title, status }, children }) => {
        const branch = children.length > 0;
        const expanded = branch && (!opened || opened.has(id));
        return (
          <li key={id}>
            <div className="docs-row">
              {branch && opened && (
                <button
                  className="docs-fold"
                  aria-expanded={expanded}
                  aria-label={`Вложенные: ${title}`}
                  onClick={() => toggle(id)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m6 3.5 4.5 4.5L6 12.5" />
                  </svg>
                </button>
              )}
              <DocumentLink id={id} current={id === selected} status={status}>
                {title}
              </DocumentLink>
            </div>
            {expanded && (
              <Tree
                nodes={children}
                selected={selected}
                opened={opened}
                toggle={toggle}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
