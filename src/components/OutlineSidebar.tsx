import { PanelLeftClose } from "lucide-react";
import type { HeadingItem } from "../markdown/headings.ts";

export interface OutlineSidebarProps {
  headings: HeadingItem[];
  activeHeadingId?: string | null;
  isOpen: boolean;
  onSelectHeading: (id: string) => void;
  onClose: () => void;
}

export function OutlineSidebar({
  headings,
  activeHeadingId,
  isOpen,
  onSelectHeading,
  onClose,
}: OutlineSidebarProps) {
  if (!isOpen) {
    return null;
  }

  const minLevel =
    headings.length > 0
      ? Math.min(...headings.map((item) => item.level))
      : 1;

  return (
    <aside className="outline-sidebar" aria-label="Document outline">
      <div className="outline-header">
        <span className="outline-title">Outline</span>
        <button
          type="button"
          className="outline-close-btn"
          onClick={onClose}
          aria-label="Collapse outline sidebar"
          title="Collapse outline (Ctrl+Shift+O)"
        >
          <PanelLeftClose size={15} aria-hidden="true" />
        </button>
      </div>

      {headings.length === 0 ? (
        <p className="outline-empty">No headings in this document</p>
      ) : (
        <nav className="outline-nav" aria-label="Headings">
          <ul className="outline-list">
            {headings.map((heading) => {
              const indent = Math.max(0, heading.level - minLevel);
              const isActive = heading.id === activeHeadingId;
              return (
                <li key={heading.id} className="outline-item">
                  <button
                    type="button"
                    className={`outline-link${isActive ? " is-active" : ""}`}
                    data-level={heading.level}
                    style={{ paddingLeft: `${0.75 + indent * 0.75}rem` }}
                    title={heading.text}
                    onClick={() => onSelectHeading(heading.id)}
                  >
                    <span className="outline-link-text">{heading.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </aside>
  );
}
