import { useCallback, useEffect, useRef, useState } from "react";

export type TabMode = "reader" | "rich" | "split";

export interface TabItem {
  id: string;
  path: string | null;
  name: string;
  content: string;
  savedContent: string;
  dir?: string;
  isDirty: boolean;
  mode: TabMode;
  scrollTop: number;
}

export interface RecentFile {
  path: string;
  name: string;
  dir?: string;
  lastOpenedAt: number;
}

export interface TabsState {
  tabs: TabItem[];
  activeTabId: string | null;
  recentFiles: RecentFile[];
}

export interface OpenFileInput {
  path: string | null;
  name: string;
  content: string;
  dir?: string;
  mode?: TabMode;
}

export interface CloseTabResult {
  nextState: TabsState;
  needsConfirm: boolean;
}

export const MAX_RECENT_FILES = 10;
const RECENT_FILES_STORAGE_KEY = "md-viewer:recent-files";

let tabIdCounter = 0;

function generateTabId(): string {
  tabIdCounter += 1;
  return `tab-${Date.now()}-${tabIdCounter}`;
}

export function createInitialTabsState(
  recentFiles: RecentFile[] = [],
): TabsState {
  return {
    tabs: [],
    activeTabId: null,
    recentFiles: recentFiles.slice(0, MAX_RECENT_FILES),
  };
}

function upsertRecentFile(
  recentFiles: RecentFile[],
  file: { path: string | null; name: string; dir?: string },
): RecentFile[] {
  if (!file.path) {
    return recentFiles;
  }

  const entry: RecentFile = {
    path: file.path,
    name: file.name,
    dir: file.dir,
    lastOpenedAt: Date.now(),
  };

  const deduplicated = recentFiles.filter((item) => item.path !== file.path);
  return [entry, ...deduplicated].slice(0, MAX_RECENT_FILES);
}

/**
 * Opens a file in a tab. If a tab with the same non-null `path` is already open,
 * activates it without duplicating. Updates `recentFiles` (most recent first, capped at 10).
 */
export function openFileTab(state: TabsState, file: OpenFileInput): TabsState {
  const nextRecentFiles = upsertRecentFile(state.recentFiles, file);

  if (file.path !== null) {
    const existing = state.tabs.find((tab) => tab.path === file.path);
    if (existing) {
      return {
        ...state,
        activeTabId: existing.id,
        recentFiles: nextRecentFiles,
      };
    }
  }

  const newTab: TabItem = {
    id: generateTabId(),
    path: file.path,
    name: file.name,
    content: file.content,
    savedContent: file.content,
    dir: file.dir,
    isDirty: false,
    mode: file.mode ?? "reader",
    scrollTop: 0,
  };

  return {
    tabs: [...state.tabs, newTab],
    activeTabId: newTab.id,
    recentFiles: nextRecentFiles,
  };
}

/**
 * Closes a tab by id. If the tab has unsaved changes (`isDirty`) and `force` is not true,
 * returns `{ nextState: state, needsConfirm: true }` without closing the tab.
 */
export function closeTab(
  state: TabsState,
  id: string,
  force = false,
): CloseTabResult {
  const index = state.tabs.findIndex((tab) => tab.id === id);
  if (index === -1) {
    return { nextState: state, needsConfirm: false };
  }

  const target = state.tabs[index];
  if (target.isDirty && !force) {
    return { nextState: state, needsConfirm: true };
  }

  const nextTabs = state.tabs.filter((tab) => tab.id !== id);
  let nextActiveTabId = state.activeTabId;

  if (state.activeTabId === id) {
    if (nextTabs.length === 0) {
      nextActiveTabId = null;
    } else {
      const nextIndex = Math.min(index, nextTabs.length - 1);
      nextActiveTabId = nextTabs[nextIndex].id;
    }
  }

  return {
    nextState: {
      ...state,
      tabs: nextTabs,
      activeTabId: nextActiveTabId,
    },
    needsConfirm: false,
  };
}

/**
 * Updates a tab's content and computes `isDirty` against `savedContent`.
 */
export function updateTabContent(
  state: TabsState,
  id: string,
  content: string,
): TabsState {
  let changed = false;
  const nextTabs = state.tabs.map((tab) => {
    if (tab.id !== id) {
      return tab;
    }
    const isDirty = content !== tab.savedContent;
    if (tab.content === content && tab.isDirty === isDirty) {
      return tab;
    }
    changed = true;
    return {
      ...tab,
      content,
      isDirty,
    };
  });

  if (!changed) {
    return state;
  }

  return {
    ...state,
    tabs: nextTabs,
  };
}

/**
 * Marks a tab as saved by setting `savedContent = content`, `isDirty = false`,
 * and optionally updating its `path`, `name`, and `dir`.
 */
export function markTabSaved(
  state: TabsState,
  id: string,
  path?: string,
  name?: string,
  dir?: string,
): TabsState {
  let savedTab: TabItem | null = null;
  const nextTabs = state.tabs.map((tab) => {
    if (tab.id !== id) {
      return tab;
    }
    const updated: TabItem = {
      ...tab,
      savedContent: tab.content,
      isDirty: false,
      path: path !== undefined ? path : tab.path,
      name: name !== undefined ? name : tab.name,
      dir: dir !== undefined ? dir : tab.dir,
    };
    savedTab = updated;
    return updated;
  });

  if (!savedTab) {
    return state;
  }

  const resolvedTab = savedTab as TabItem;
  const nextRecentFiles = upsertRecentFile(state.recentFiles, {
    path: resolvedTab.path,
    name: resolvedTab.name,
    dir: resolvedTab.dir,
  });

  return {
    ...state,
    tabs: nextTabs,
    recentFiles: nextRecentFiles,
  };
}

export function setActiveTab(state: TabsState, id: string): TabsState {
  if (state.activeTabId === id) {
    return state;
  }
  if (!state.tabs.some((tab) => tab.id === id)) {
    return state;
  }
  return {
    ...state,
    activeTabId: id,
  };
}

export function reorderTab(
  state: TabsState,
  fromId: string,
  toId: string,
): TabsState {
  if (fromId === toId) {
    return state;
  }
  const fromIndex = state.tabs.findIndex((tab) => tab.id === fromId);
  const toIndex = state.tabs.findIndex((tab) => tab.id === toId);
  if (fromIndex === -1 || toIndex === -1) {
    return state;
  }
  const nextTabs = [...state.tabs];
  const [moved] = nextTabs.splice(fromIndex, 1);
  nextTabs.splice(toIndex, 0, moved);
  return {
    ...state,
    tabs: nextTabs,
  };
}

export function setTabMode(
  state: TabsState,
  id: string,
  mode: TabMode,
): TabsState {
  let changed = false;
  const nextTabs = state.tabs.map((tab) => {
    if (tab.id !== id || tab.mode === mode) {
      return tab;
    }
    changed = true;
    return { ...tab, mode };
  });

  return changed ? { ...state, tabs: nextTabs } : state;
}

const MODE_CYCLE_ORDER: Record<TabMode, TabMode> = {
  reader: "rich",
  rich: "split",
  split: "reader",
};

export function toggleTabMode(state: TabsState, id: string): TabsState {
  const target = state.tabs.find((tab) => tab.id === id);
  if (!target) {
    return state;
  }
  return setTabMode(state, id, target.mode === "reader" ? "split" : "reader");
}

export function cycleTabMode(state: TabsState, id: string): TabsState {
  const target = state.tabs.find((tab) => tab.id === id);
  if (!target) {
    return state;
  }
  return setTabMode(state, id, MODE_CYCLE_ORDER[target.mode]);
}

export function setTabScrollTop(
  state: TabsState,
  id: string,
  scrollTop: number,
): TabsState {
  let changed = false;
  const nextTabs = state.tabs.map((tab) => {
    if (tab.id !== id || tab.scrollTop === scrollTop) {
      return tab;
    }
    changed = true;
    return { ...tab, scrollTop };
  });

  return changed ? { ...state, tabs: nextTabs } : state;
}

export function removeRecentFile(state: TabsState, path: string): TabsState {
  const nextRecentFiles = state.recentFiles.filter(
    (item) => item.path !== path,
  );
  if (nextRecentFiles.length === state.recentFiles.length) {
    return state;
  }
  return {
    ...state,
    recentFiles: nextRecentFiles,
  };
}

export function clearRecentFiles(state: TabsState): TabsState {
  if (state.recentFiles.length === 0) {
    return state;
  }
  return {
    ...state,
    recentFiles: [],
  };
}

function loadRecentFiles(): RecentFile[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RECENT_FILES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is RecentFile =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as RecentFile).path === "string" &&
          typeof (item as RecentFile).name === "string",
      )
      .slice(0, MAX_RECENT_FILES);
  } catch {
    return [];
  }
}

function saveRecentFiles(recentFiles: RecentFile[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      RECENT_FILES_STORAGE_KEY,
      JSON.stringify(recentFiles.slice(0, MAX_RECENT_FILES)),
    );
  } catch {
    // Ignore storage quota or restricted environment errors.
  }
}

export function useTabsStore() {
  const [state, setState] = useState<TabsState>(() =>
    createInitialTabsState(loadRecentFiles()),
  );
  const stateRef = useRef<TabsState>(state);
  stateRef.current = state;

  useEffect(() => {
    saveRecentFiles(state.recentFiles);
  }, [state.recentFiles]);

  const activeTab =
    state.tabs.find((tab) => tab.id === state.activeTabId) ?? null;

  const openFile = useCallback((file: OpenFileInput) => {
    setState((prev) => openFileTab(prev, file));
  }, []);

  const closeTabById = useCallback(
    (id: string, force = false): CloseTabResult => {
      const result = closeTab(stateRef.current, id, force);
      if (!result.needsConfirm) {
        stateRef.current = result.nextState;
        setState(result.nextState);
      }
      return result;
    },
    [],
  );

  const selectTab = useCallback((id: string) => {
    setState((prev) => setActiveTab(prev, id));
  }, []);

  const reorderTabs = useCallback((fromId: string, toId: string) => {
    setState((prev) => reorderTab(prev, fromId, toId));
  }, []);

  const updateContent = useCallback((id: string, content: string) => {
    setState((prev) => updateTabContent(prev, id, content));
  }, []);

  const markSaved = useCallback(
    (id: string, path?: string, name?: string, dir?: string) => {
      setState((prev) => markTabSaved(prev, id, path, name, dir));
    },
    [],
  );

  const setMode = useCallback((id: string, mode: TabMode) => {
    setState((prev) => setTabMode(prev, id, mode));
  }, []);

  const toggleMode = useCallback((id: string) => {
    setState((prev) => toggleTabMode(prev, id));
  }, []);

  const cycleMode = useCallback((id: string) => {
    setState((prev) => cycleTabMode(prev, id));
  }, []);

  const updateScrollTop = useCallback((id: string, scrollTop: number) => {
    setState((prev) => setTabScrollTop(prev, id, scrollTop));
  }, []);

  const removeRecent = useCallback((path: string) => {
    setState((prev) => removeRecentFile(prev, path));
  }, []);

  const clearRecent = useCallback(() => {
    setState((prev) => clearRecentFiles(prev));
  }, []);

  return {
    state,
    tabs: state.tabs,
    activeTabId: state.activeTabId,
    activeTab,
    recentFiles: state.recentFiles,
    openFile,
    closeTabById,
    selectTab,
    reorderTab: reorderTabs,
    updateContent,
    markSaved,
    setMode,
    toggleMode,
    cycleMode,
    updateScrollTop,
    removeRecent,
    clearRecent,
  };
}
