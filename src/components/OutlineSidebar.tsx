import { useCallback, useEffect, useRef, useState } from "react";
import { PanelLeftClose } from "lucide-react";
import type { HeadingItem } from "../markdown/headings.ts";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export const OUTLINE_WIDTH_STORAGE_KEY = "md-viewer:outline-width";
export const DEFAULT_OUTLINE_WIDTH = 250;
export const MIN_OUTLINE_WIDTH = 160;
export const MAX_OUTLINE_WIDTH = 520;

export function clampOutlineWidth(width: number): number {
  if (!Number.isFinite(width)) {
    return DEFAULT_OUTLINE_WIDTH;
  }
  return Math.min(MAX_OUTLINE_WIDTH, Math.max(MIN_OUTLINE_WIDTH, Math.round(width)));
}

export function loadOutlineWidth(): number {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return DEFAULT_OUTLINE_WIDTH;
    }
    const raw = window.localStorage.getItem(OUTLINE_WIDTH_STORAGE_KEY);
    if (raw === null) {
      return DEFAULT_OUTLINE_WIDTH;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      return DEFAULT_OUTLINE_WIDTH;
    }
    return clampOutlineWidth(parsed);
  } catch {
    return DEFAULT_OUTLINE_WIDTH;
  }
}

export function saveOutlineWidth(width: number): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(
      OUTLINE_WIDTH_STORAGE_KEY,
      String(clampOutlineWidth(width)),
    );
  } catch {
    // Ignore storage quota or restricted environment errors.
  }
}

export interface OutlineSidebarProps {
  headings: HeadingItem[];
  activeHeadingId?: string | null;
  isOpen: boolean;
  language?: ResolvedLanguage;
  width?: number;
  onWidthChange?: (width: number) => void;
  onSelectHeading: (id: string) => void;
  onClose: () => void;
}

export function OutlineSidebar({
  headings,
  activeHeadingId,
  isOpen,
  language = "en",
  width = DEFAULT_OUTLINE_WIDTH,
  onWidthChange,
  onSelectHeading,
  onClose,
}: OutlineSidebarProps) {
  const [isDragging, setIsDragging] = useState(false);
  const cleanupDragRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    };
  }, []);

  const handleResizeMouseDown = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!onWidthChange) {
        return;
      }
      event.preventDefault();
      cleanupDragRef.current?.();

      const startX = event.clientX;
      const startWidth = clampOutlineWidth(width);
      setIsDragging(true);

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const delta = moveEvent.clientX - startX;
        onWidthChange(clampOutlineWidth(startWidth + delta));
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
        cleanupDragRef.current = null;
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      cleanupDragRef.current = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    },
    [width, onWidthChange],
  );

  if (!isOpen) {
    return null;
  }

  const t = getTranslations(language).outline;
  const clampedWidth = clampOutlineWidth(width);
  const minLevel =
    headings.length > 0
      ? Math.min(...headings.map((item) => item.level))
      : 1;

  return (
    <aside
      className="outline-sidebar"
      aria-label={t.asideAria}
      style={{ width: `${clampedWidth}px` }}
    >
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
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t.asideAria}
        aria-valuemin={MIN_OUTLINE_WIDTH}
        aria-valuemax={MAX_OUTLINE_WIDTH}
        aria-valuenow={clampedWidth}
        className={`outline-resize-handle${isDragging ? " is-dragging" : ""}`}
        onMouseDown={handleResizeMouseDown}
      />
    </aside>
  );
}
