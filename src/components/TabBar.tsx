import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import type { TabItem } from "../state/tabs.ts";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export interface TabBarProps {
  tabs: TabItem[];
  activeTabId: string | null;
  language?: ResolvedLanguage;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onReorderTab?: (fromId: string, toId: string) => void;
  onTabContextMenu?: (tab: TabItem, position: { x: number; y: number }) => void;
}

const TAB_SCROLL_STEP_PX = 200;
const DRAG_ARROW_HOVER_DELAY_MS = 500;
const DRAG_ARROW_REPEAT_INTERVAL_MS = 250;

export function TabBar({
  tabs,
  activeTabId,
  language = "en",
  onSelectTab,
  onCloseTab,
  onReorderTab,
  onTabContextMenu,
}: TabBarProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const dragSourceIdRef = useRef<string | null>(null);
  const hoverScrollTimeoutRef = useRef<number | null>(null);
  const hoverScrollIntervalRef = useRef<number | null>(null);
  const hoverScrollDirectionRef = useRef<"left" | "right" | null>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [draggingTabId, setDraggingTabId] = useState<string | null>(null);
  const [dropTargetTabId, setDropTargetTabId] = useState<string | null>(null);

  const scrollByOffset = useCallback((offset: number) => {
    listRef.current?.scrollBy?.({ left: offset, behavior: "smooth" });
  }, []);

  const clearHoverScrollTimers = useCallback(() => {
    if (hoverScrollTimeoutRef.current !== null) {
      window.clearTimeout(hoverScrollTimeoutRef.current);
      hoverScrollTimeoutRef.current = null;
    }
    if (hoverScrollIntervalRef.current !== null) {
      window.clearInterval(hoverScrollIntervalRef.current);
      hoverScrollIntervalRef.current = null;
    }
    hoverScrollDirectionRef.current = null;
  }, []);

  const clearDragState = useCallback(() => {
    dragSourceIdRef.current = null;
    setDraggingTabId(null);
    setDropTargetTabId(null);
    clearHoverScrollTimers();
  }, [clearHoverScrollTimers]);

  const startArrowDragHover = useCallback(
    (direction: "left" | "right") => {
      if (draggingTabId === null && dragSourceIdRef.current === null) {
        return;
      }
      if (hoverScrollDirectionRef.current === direction) {
        return;
      }
      clearHoverScrollTimers();
      hoverScrollDirectionRef.current = direction;
      const offset =
        direction === "left" ? -TAB_SCROLL_STEP_PX : TAB_SCROLL_STEP_PX;
      hoverScrollTimeoutRef.current = window.setTimeout(() => {
        hoverScrollTimeoutRef.current = null;
        scrollByOffset(offset);
        hoverScrollIntervalRef.current = window.setInterval(() => {
          scrollByOffset(offset);
        }, DRAG_ARROW_REPEAT_INTERVAL_MS);
      }, DRAG_ARROW_HOVER_DELAY_MS);
    },
    [clearHoverScrollTimers, draggingTabId, scrollByOffset],
  );

  useEffect(() => {
    return () => {
      clearHoverScrollTimers();
    };
  }, [clearHoverScrollTimers]);

  const updateScrollButtons = useCallback(() => {
    const el = listRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(maxScrollLeft > 1 && el.scrollLeft < maxScrollLeft - 1);
  }, []);

  useEffect(() => {
    updateScrollButtons();
  }, [tabs.length, updateScrollButtons]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        updateScrollButtons();
      });
      observer.observe(el);
    }

    window.addEventListener("resize", updateScrollButtons);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateScrollButtons);
    };
  }, [tabs.length, updateScrollButtons]);

  useEffect(() => {
    const el = listRef.current;
    if (!activeTabId || !el) return;

    const tabElements = el.querySelectorAll<HTMLElement>("[data-tab-id]");
    for (const tabEl of tabElements) {
      if (tabEl.dataset.tabId === activeTabId) {
        tabEl.scrollIntoView?.({
          behavior: "smooth",
          block: "nearest",
          inline: "nearest",
        });
        break;
      }
    }
  }, [activeTabId, tabs.length]);

  if (tabs.length === 0) {
    return null;
  }

  const t = getTranslations(language).tabBar;

  return (
    <div className="tab-bar">
      {canScrollLeft && (
        <button
          type="button"
          className="tab-scroll-btn tab-scroll-btn-left"
          aria-label={t.scrollLeft}
          title={t.scrollLeft}
          onClick={() => scrollByOffset(-TAB_SCROLL_STEP_PX)}
          onDragEnter={(event) => {
            if (dragSourceIdRef.current !== null || draggingTabId !== null) {
              event.preventDefault();
              startArrowDragHover("left");
            }
          }}
          onDragOver={(event) => {
            if (dragSourceIdRef.current !== null || draggingTabId !== null) {
              event.preventDefault();
              startArrowDragHover("left");
            }
          }}
          onDragLeave={clearHoverScrollTimers}
          onDrop={(event) => {
            if (dragSourceIdRef.current !== null || draggingTabId !== null) {
              event.preventDefault();
              clearDragState();
            }
          }}
        >
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
      )}
      <div
        ref={listRef}
        className="tab-list"
        role="tablist"
        aria-label={t.tablistAria}
        onScroll={updateScrollButtons}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const isDragging = draggingTabId === tab.id;
          const isDropTarget =
            dropTargetTabId === tab.id && draggingTabId !== tab.id;
          const closeLabel = t.closeTab(tab.name);
          return (
            <div
              key={tab.id}
              data-tab-id={tab.id}
              role="tab"
              tabIndex={isActive ? 0 : -1}
              aria-selected={isActive}
              draggable={Boolean(onReorderTab) && tabs.length > 1}
              className={`tab-item${isActive ? " is-active" : ""}${isDragging ? " is-dragging" : ""}${isDropTarget ? " is-drop-target" : ""}`}
              title={tab.path ?? tab.name}
              onClick={() => onSelectTab(tab.id)}
              onDragStart={(event) => {
                dragSourceIdRef.current = tab.id;
                setDraggingTabId(tab.id);
                if (event.dataTransfer) {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", tab.id);
                }
              }}
              onDragOver={(event) => {
                const sourceId = dragSourceIdRef.current ?? draggingTabId;
                if (!sourceId) return;
                event.preventDefault();
                if (event.dataTransfer) {
                  event.dataTransfer.dropEffect = "move";
                }
                if (sourceId && sourceId !== tab.id && dropTargetTabId !== tab.id) {
                  setDropTargetTabId(tab.id);
                }
              }}
              onDragLeave={() => {
                if (dropTargetTabId === tab.id) {
                  setDropTargetTabId(null);
                }
              }}
              onDrop={(event) => {
                const sourceId = dragSourceIdRef.current ?? draggingTabId;
                if (!sourceId) return;
                event.preventDefault();
                const fromId =
                  event.dataTransfer?.getData("text/plain") ||
                  dragSourceIdRef.current;
                if (fromId && fromId !== tab.id) {
                  onReorderTab?.(fromId, tab.id);
                }
                clearDragState();
              }}
              onDragEnd={clearDragState}
              onContextMenu={(event) => {
                event.preventDefault();
                onTabContextMenu?.(tab, { x: event.clientX, y: event.clientY });
              }}
              onMouseDown={(event) => {
                if (event.button === 1) {
                  event.preventDefault();
                  onCloseTab(tab.id);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectTab(tab.id);
                }
              }}
            >
              <FileText className="tab-icon" size={14} aria-hidden="true" />
              <span className="tab-name">{tab.name}</span>
              {tab.isDirty && (
                <span
                  className="tab-dirty-dot"
                  title={t.unsavedChanges}
                  aria-label={t.unsavedChanges}
                />
              )}
              <button
                type="button"
                className="tab-close-btn"
                aria-label={closeLabel}
                title={closeLabel}
                onClick={(event) => {
                  event.stopPropagation();
                  onCloseTab(tab.id);
                }}
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
      {canScrollRight && (
        <button
          type="button"
          className="tab-scroll-btn tab-scroll-btn-right"
          aria-label={t.scrollRight}
          title={t.scrollRight}
          onClick={() => scrollByOffset(TAB_SCROLL_STEP_PX)}
          onDragEnter={(event) => {
            if (dragSourceIdRef.current !== null || draggingTabId !== null) {
              event.preventDefault();
              startArrowDragHover("right");
            }
          }}
          onDragOver={(event) => {
            if (dragSourceIdRef.current !== null || draggingTabId !== null) {
              event.preventDefault();
              startArrowDragHover("right");
            }
          }}
          onDragLeave={clearHoverScrollTimers}
          onDrop={(event) => {
            if (dragSourceIdRef.current !== null || draggingTabId !== null) {
              event.preventDefault();
              clearDragState();
            }
          }}
        >
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
