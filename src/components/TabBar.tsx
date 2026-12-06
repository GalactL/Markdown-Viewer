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
const TAB_DRAG_THRESHOLD_PX = 5;

function isPointInsideElement(
  el: HTMLElement | null,
  clientX: number,
  clientY: number,
): boolean {
  if (!el) return false;
  const rect = el.getBoundingClientRect();
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    clientX >= rect.left &&
    clientX <= rect.right &&
    clientY >= rect.top &&
    clientY <= rect.bottom
  );
}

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
  const leftScrollBtnRef = useRef<HTMLButtonElement | null>(null);
  const rightScrollBtnRef = useRef<HTMLButtonElement | null>(null);
  const dragSourceIdRef = useRef<string | null>(null);
  const suppressClickRef = useRef(false);
  const suppressClickTimeoutRef = useRef<number | null>(null);
  const activePointerCleanupRef = useRef<(() => void) | null>(null);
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

  const findTabIdAtClientX = useCallback((clientX: number): string | null => {
    const listEl = listRef.current;
    if (!listEl) return null;
    const tabElements = listEl.querySelectorAll<HTMLElement>("[data-tab-id]");
    for (const tabEl of tabElements) {
      const rect = tabEl.getBoundingClientRect();
      if (rect.width > 0 && clientX >= rect.left && clientX <= rect.right) {
        return tabEl.dataset.tabId ?? null;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    return () => {
      activePointerCleanupRef.current?.();
      if (suppressClickTimeoutRef.current !== null) {
        window.clearTimeout(suppressClickTimeoutRef.current);
      }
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
          ref={leftScrollBtnRef}
          type="button"
          className="tab-scroll-btn tab-scroll-btn-left"
          aria-label={t.scrollLeft}
          title={t.scrollLeft}
          onClick={() => scrollByOffset(-TAB_SCROLL_STEP_PX)}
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
              className={`tab-item${isActive ? " is-active" : ""}${isDragging ? " is-dragging" : ""}${isDropTarget ? " is-drop-target" : ""}`}
              title={tab.path ?? tab.name}
              onClick={() => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false;
                  return;
                }
                onSelectTab(tab.id);
              }}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                if (
                  (event.target as HTMLElement | null)?.closest(
                    ".tab-close-btn",
                  )
                ) {
                  return;
                }
                if (!onReorderTab || tabs.length <= 1) return;

                activePointerCleanupRef.current?.();

                const startX = event.clientX;
                const startY = event.clientY;
                const sourceId = tab.id;
                let isDraggingTab = false;
                let currentDropTargetId: string | null = null;

                const cleanup = () => {
                  window.removeEventListener("pointermove", handlePointerMove);
                  window.removeEventListener("pointerup", handlePointerUp);
                  window.removeEventListener(
                    "pointercancel",
                    handlePointerCancel,
                  );
                  if (activePointerCleanupRef.current === cleanup) {
                    activePointerCleanupRef.current = null;
                  }
                };

                const handlePointerMove = (moveEvent: PointerEvent) => {
                  if (!isDraggingTab) {
                    if (
                      Math.hypot(
                        moveEvent.clientX - startX,
                        moveEvent.clientY - startY,
                      ) < TAB_DRAG_THRESHOLD_PX
                    ) {
                      return;
                    }
                    isDraggingTab = true;
                    dragSourceIdRef.current = sourceId;
                    suppressClickRef.current = true;
                    setDraggingTabId(sourceId);
                  }

                  const hoveredTabId = findTabIdAtClientX(moveEvent.clientX);
                  const nextDropTargetId =
                    hoveredTabId && hoveredTabId !== sourceId
                      ? hoveredTabId
                      : null;
                  if (currentDropTargetId !== nextDropTargetId) {
                    currentDropTargetId = nextDropTargetId;
                    setDropTargetTabId(nextDropTargetId);
                  }

                  if (
                    isPointInsideElement(
                      leftScrollBtnRef.current,
                      moveEvent.clientX,
                      moveEvent.clientY,
                    )
                  ) {
                    startArrowDragHover("left");
                  } else if (
                    isPointInsideElement(
                      rightScrollBtnRef.current,
                      moveEvent.clientX,
                      moveEvent.clientY,
                    )
                  ) {
                    startArrowDragHover("right");
                  } else {
                    clearHoverScrollTimers();
                  }
                };

                const handlePointerUp = (upEvent: PointerEvent) => {
                  cleanup();
                  if (isDraggingTab) {
                    const targetId =
                      currentDropTargetId ??
                      findTabIdAtClientX(upEvent.clientX);
                    if (targetId && targetId !== sourceId) {
                      onReorderTab(sourceId, targetId);
                    }
                    clearDragState();
                    if (suppressClickTimeoutRef.current !== null) {
                      window.clearTimeout(suppressClickTimeoutRef.current);
                    }
                    suppressClickTimeoutRef.current = window.setTimeout(() => {
                      suppressClickRef.current = false;
                      suppressClickTimeoutRef.current = null;
                    }, 0);
                  }
                };

                const handlePointerCancel = () => {
                  cleanup();
                  suppressClickRef.current = false;
                  if (isDraggingTab) {
                    clearDragState();
                  }
                };

                activePointerCleanupRef.current = cleanup;
                window.addEventListener("pointermove", handlePointerMove);
                window.addEventListener("pointerup", handlePointerUp);
                window.addEventListener("pointercancel", handlePointerCancel);
              }}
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
          ref={rightScrollBtnRef}
          type="button"
          className="tab-scroll-btn tab-scroll-btn-right"
          aria-label={t.scrollRight}
          title={t.scrollRight}
          onClick={() => scrollByOffset(TAB_SCROLL_STEP_PX)}
        >
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
