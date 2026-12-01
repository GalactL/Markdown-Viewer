import { PanelLeftClose } from "lucide-react";
import type { HeadingItem } from "../markdown/headings.ts";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export interface OutlineSidebarProps {
  headings: HeadingItem[];
  activeHeadingId?: string | null;
  isOpen: boolean;
  language?: ResolvedLanguage;
  onSelectHeading: (id: string) => void;
  onClose: () => void;
}

export function OutlineSidebar({
  headings,
  activeHeadingId,
  isOpen,
  language = "en",
  onSelectHeading,
  onClose,
}: OutlineSidebarProps) {
  if (!isOpen) {
    return null;
  }

  const t = getTranslations(language).outline;
  const minLevel =
    headings.length > 0
      ? Math.min(...headings.map((item) => item.level))
      : 1;

  return (
    <aside className="outline-sidebar" aria-label={t.asideAria}>
      <div className="outline-header">
        <span className="outline-title">{t.title}</span>
        <button
          type="button"
          className="outline-close-btn"
          onClick={onClose}
          aria-label={t.collapseAria}
          title={t.collapseTitle}
        >
          <PanelLeftClose size={15} aria-hidden="true" />
        </button>
      </div>

      {headings.length === 0 ? (
        <p className="outline-empty">{t.empty}</p>
      ) : (
        <nav className="outline-nav" aria-label={t.headingsAria}>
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
