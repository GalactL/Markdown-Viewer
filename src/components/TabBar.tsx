import { FileText, X } from "lucide-react";
import type { TabItem } from "../state/tabs.ts";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export interface TabBarProps {
  tabs: TabItem[];
  activeTabId: string | null;
  language?: ResolvedLanguage;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onTabContextMenu?: (tab: TabItem, position: { x: number; y: number }) => void;
}

export function TabBar({
  tabs,
  activeTabId,
  language = "en",
  onSelectTab,
  onCloseTab,
  onTabContextMenu,
}: TabBarProps) {
  if (tabs.length === 0) {
    return null;
  }

  const t = getTranslations(language).tabBar;

  return (
    <div className="tab-bar" role="tablist" aria-label={t.tablistAria}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        const closeLabel = t.closeTab(tab.name);
        return (
          <div
            key={tab.id}
            role="tab"
            tabIndex={isActive ? 0 : -1}
            aria-selected={isActive}
            className={`tab-item${isActive ? " is-active" : ""}`}
            title={tab.path ?? tab.name}
            onClick={() => onSelectTab(tab.id)}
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
  );
}
