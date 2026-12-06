/// <reference types="vite/client" />
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open as openDialog, save as saveDialog } from "@tauri-apps/plugin-dialog";
import {
  Clock,
  Download,
  FileCode,
  FileText,
  FolderOpen,
  Printer,
  Trash2,
  Upload,
} from "lucide-react";

import "katex/dist/katex.min.css";
import "./styles/themes.css";
import "./styles/markdown.css";
import "./styles/app.css";
import "./styles/print.css";

import themesCssRaw from "./styles/themes.css?raw";
import markdownCssRaw from "./styles/markdown.css?raw";
import katexCssRaw from "katex/dist/katex.min.css?raw";

import type { HeadingItem } from "./markdown/headings.ts";
import { renderMermaidDiagrams } from "./markdown/mermaid.ts";
import { renderMarkdown } from "./markdown/renderer.ts";
import { buildStandaloneHtml } from "./export/htmlExport.ts";
import { resolveExternalChange } from "./state/liveReload.ts";
import {
  DEFAULT_SETTINGS,
  ZOOM_STEP,
  applySettingsToDocument,
  clampZoom,
  loadSettings,
  normalizeSettings,
  saveSettings,
  SETTINGS_STORAGE_KEY,
  type AppSettings,
  type LanguageSetting,
} from "./state/settings.ts";
import { useTabsStore, type TabItem } from "./state/tabs.ts";
import {
  STARTUP_UPDATE_CHECK_DELAY_MS,
  checkForAppUpdate,
  formatUpdateVersion,
  setSkippedUpdateVersion,
  type AvailableUpdate,
} from "./state/updater.ts";
import { ConflictBanner } from "./components/ConflictBanner.tsx";
import {
  OutlineSidebar,
  loadOutlineWidth,
  saveOutlineWidth,
} from "./components/OutlineSidebar.tsx";
import { ReaderView } from "./components/ReaderView.tsx";
import { RichEditor } from "./components/RichEditor.tsx";
import { SearchBar } from "./components/SearchBar.tsx";
import { SettingsModal } from "./components/SettingsModal.tsx";
import { SplitEditor } from "./components/SplitEditor.tsx";
import { StatusBar } from "./components/StatusBar.tsx";
import { UpdatePrompt } from "./components/UpdatePrompt.tsx";
import { ContextMenu, type ContextMenuItem } from "./components/ContextMenu.tsx";
import {
  TRANSLATIONS,
  getTranslations,
  resolveLanguage,
  type ResolvedLanguage,
} from "./i18n/translations.ts";

const NARROW_VIEWPORT_MEDIA_QUERY = "(max-width: 768px)";
const NARROW_VIEWPORT_MAX_WIDTH = 768;

function isNarrowViewport(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  if (typeof window.matchMedia === "function") {
    return window.matchMedia(NARROW_VIEWPORT_MEDIA_QUERY).matches;
  }
  return window.innerWidth <= NARROW_VIEWPORT_MAX_WIDTH;
}

export interface ContextMenuActions {
  isTauri: boolean;
  revealInFolder: (path: string) => void;
  copyPath: (path: string) => void;
}

export function buildTabContextMenuItems(
  tab: Pick<TabItem, "id" | "path">,
  actions: ContextMenuActions & {
    onCloseTab: (tabId: string) => void;
    onCloseAllTabs: () => void;
  },
  language: ResolvedLanguage = "en",
): ContextMenuItem[] {
  const t = getTranslations(language).contextMenu;
  const tabPath = tab.path;
  return [
    {
      id: "reveal-in-folder",
      label: t.openContainingFolder,
      disabled: tabPath === null || !actions.isTauri,
      onSelect: () => {
        if (tabPath) {
          actions.revealInFolder(tabPath);
        }
      },
    },
    {
      id: "copy-path",
      label: t.copyPath,
      disabled: tabPath === null,
      onSelect: () => {
        if (tabPath) {
          actions.copyPath(tabPath);
        }
      },
    },
    {
      id: "close-tab",
      label: t.close,
      onSelect: () => actions.onCloseTab(tab.id),
    },
    {
      id: "close-all-tabs",
      label: t.closeAll,
      onSelect: () => actions.onCloseAllTabs(),
    },
  ];
}

export function buildRecentFileContextMenuItems(
  filePath: string,
  actions: ContextMenuActions,
  language: ResolvedLanguage = "en",
): ContextMenuItem[] {
  const t = getTranslations(language).contextMenu;
  return [
    {
      id: "reveal-in-folder",
      label: t.openContainingFolder,
      disabled: !actions.isTauri,
      onSelect: () => {
        actions.revealInFolder(filePath);
      },
    },
    {
      id: "copy-path",
      label: t.copyPath,
      onSelect: () => {
        actions.copyPath(filePath);
      },
    },
  ];
}

export interface SaveAllDirtyTabsOptions {
  tabs: TabItem[];
  activeTabId: string | null;
  saveTab: (tab: TabItem, forceSaveAs?: boolean) => Promise<boolean>;
}

export interface SaveAllDirtyTabsResult {
  savedTabs: TabItem[];
  attemptedCount: number;
  failedCount: number;
}

/**
 * Saves all dirty tabs that already have a disk path. If the active tab is dirty
 * and untitled (`path === null`), prompts Save As for it while leaving non-active
 * untitled tabs untouched.
 */
export async function saveAllDirtyTabs({
  tabs,
  activeTabId,
  saveTab,
}: SaveAllDirtyTabsOptions): Promise<SaveAllDirtyTabsResult> {
  const dirtyWithPath = tabs.filter((tab) => tab.isDirty && tab.path !== null);
  const activeTab =
    activeTabId !== null
      ? tabs.find((tab) => tab.id === activeTabId) ?? null
      : null;
  const activeDirtyUntitled =
    activeTab !== null && activeTab.isDirty && activeTab.path === null
      ? activeTab
      : null;

  const savedTabs: TabItem[] = [];
  let failedCount = 0;

  for (const tab of dirtyWithPath) {
    const ok = await saveTab(tab, false);
    if (ok) {
      savedTabs.push(tab);
    } else {
      failedCount += 1;
    }
  }

  if (activeDirtyUntitled) {
    const ok = await saveTab(activeDirtyUntitled, false);
    if (ok) {
      savedTabs.push(activeDirtyUntitled);
    } else {
      failedCount += 1;
    }
  }

  return {
    savedTabs,
    attemptedCount: dirtyWithPath.length + (activeDirtyUntitled ? 1 : 0),
    failedCount,
  };
}
import { TabBar } from "./components/TabBar.tsx";
import { Toolbar, type ThemePreference } from "./components/Toolbar.tsx";

interface FilePayload {
  path: string;
  name: string;
  content: string;
  dir: string;
}

interface FileChangedPayload {
  path: string;
}

export interface AppProps {
  /** Optional slot for T4 SplitEditor component */
  renderSplitEditor?: (props: {
    tab: TabItem;
    resolvedTheme: "light" | "dark";
    onChange: (content: string) => void;
    onSave: () => void;
  }) => ReactNode;
  /** Optional slot for T5/T6 Export menu */
  exportMenuSlot?: ReactNode;
  /** Optional handler for Settings modal (Ctrl+,) */
  onOpenSettings?: () => void;
}

const RESTORED_TABS_STORAGE_KEY = "md-viewer:open-tabs";

const exportMenuContainerStyle: CSSProperties = {
  position: "relative",
  display: "inline-flex",
};

const exportMenuDropdownStyle: CSSProperties = {
  position: "absolute",
  top: "calc(100% + 4px)",
  right: 0,
  zIndex: 40,
  minWidth: "168px",
  padding: "0.25rem",
  borderRadius: "8px",
  border: "1px solid var(--border-color)",
  backgroundColor: "var(--bg-elevated)",
  boxShadow: "0 8px 24px rgba(0, 0, 0, 0.16)",
  display: "flex",
  flexDirection: "column",
  gap: "2px",
};

const exportMenuItemStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.5rem",
  width: "100%",
  padding: "0.45rem 0.65rem",
  border: "none",
  borderRadius: "6px",
  background: "transparent",
  color: "var(--text-primary)",
  fontFamily: "inherit",
  fontSize: "0.8125rem",
  textAlign: "left",
  cursor: "pointer",
};

export function scheduleTauriWindowShow(
  showWindow: () => Promise<void>,
  fallbackMs = 600,
): () => void {
  let shown = false;
  let rafId = 0;
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const reveal = () => {
    if (shown) {
      return;
    }
    shown = true;
    if (timerId !== undefined) {
      clearTimeout(timerId);
      timerId = undefined;
    }
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    void showWindow().catch(() => {
      // Ignore if window show is unavailable
    });
  };

  rafId = requestAnimationFrame(() => {
    rafId = 0;
    reveal();
  });
  timerId = setTimeout(reveal, fallbackMs);

  return () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (timerId !== undefined) {
      clearTimeout(timerId);
      timerId = undefined;
    }
  };
}

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function isMarkdownFileName(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.endsWith(".md") || lower.endsWith(".markdown");
}

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readBrowserFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

function extractFileName(filePath: string): string {
  const parts = filePath.split(/[\\/]/);
  return parts[parts.length - 1] || filePath;
}

function extractDir(filePath: string): string {
  const idx = Math.max(filePath.lastIndexOf("/"), filePath.lastIndexOf("\\"));
  return idx > 0 ? filePath.slice(0, idx) : "";
}

function stripMarkdownExtension(name: string): string {
  return name.replace(/\.(md|markdown)$/i, "") || "document";
}

function normalizePathForCompare(filePath: string): string {
  return filePath.replace(/\\/g, "/").toLowerCase();
}

function loadRestoredTabPaths(): string[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RESTORED_TABS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is string => typeof item === "string" && item.trim().length > 0,
    );
  } catch {
    return [];
  }
}

function saveRestoredTabPaths(paths: string[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(RESTORED_TABS_STORAGE_KEY, JSON.stringify(paths));
  } catch {
    // Ignore storage quota or restricted environment errors
  }
}

function clearRestoredTabPaths(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(RESTORED_TABS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function App({
  renderSplitEditor,
  exportMenuSlot,
  onOpenSettings,
}: AppProps = {}) {
  const {
    tabs,
    activeTabId,
    activeTab,
    recentFiles,
    openFile,
    closeTabById,
    selectTab,
    reorderTab,
    updateContent,
    markSaved,
    setMode,
    cycleMode,
    updateScrollTop,
    removeRecent,
    clearRecent,
  } = useTabsStore();

  const hasSavedSettingsOnBootRef = useRef<boolean>(
    typeof window !== "undefined" &&
      typeof localStorage !== "undefined" &&
      localStorage.getItem(SETTINGS_STORAGE_KEY) !== null,
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;

  const tabsRef = useRef<TabItem[]>(tabs);
  tabsRef.current = tabs;

  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(getSystemTheme);
  const themePreference: ThemePreference = settings.theme;
  const resolvedTheme: "light" | "dark" =
    themePreference === "system" ? systemTheme : themePreference;
  const resolvedLanguage: ResolvedLanguage = resolveLanguage(settings.language);
  const t = getTranslations(resolvedLanguage);
  const tRef = useRef(t);
  tRef.current = t;

  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState<boolean>(false);
  const [pendingDiskChanges, setPendingDiskChanges] = useState<
    Record<string, string>
  >({});

  const [headings, setHeadings] = useState<HeadingItem[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const [scrollToHeadingRequest, setScrollToHeadingRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);

  const [isOutlineOpen, setIsOutlineOpen] = useState<boolean>(
    () => !isNarrowViewport(),
  );
  const [outlineWidth, setOutlineWidth] = useState<number>(loadOutlineWidth);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchMatchCount, setSearchMatchCount] = useState<number>(0);
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);
  const [searchFocusTrigger, setSearchFocusTrigger] = useState<number>(0);

  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [pendingCloseTabId, setPendingCloseTabId] = useState<string | null>(null);
  const [isPendingCloseAll, setIsPendingCloseAll] = useState<boolean>(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);
  const [isPendingExit, setIsPendingExit] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<AvailableUpdate | null>(
    null,
  );
  const [isUpdatePromptOpen, setIsUpdatePromptOpen] = useState<boolean>(false);
  const [isCheckingForUpdates, setIsCheckingForUpdates] =
    useState<boolean>(false);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<string | null>(
    null,
  );
  const [isInstallingUpdate, setIsInstallingUpdate] = useState<boolean>(false);
  const [updateInstallError, setUpdateInstallError] = useState<string | null>(
    null,
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const watchedPathsRef = useRef<Set<string>>(new Set());
  const hasRestoredTabsRef = useRef<boolean>(false);
  const hasRunStartupUpdateCheckRef = useRef<boolean>(false);

  const clearPendingDiskChange = useCallback((tabId: string) => {
    setPendingDiskChanges((prev) => {
      if (!(tabId in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[tabId];
      return next;
    });
  }, []);

  // Auto-collapse Outline when entering a narrow viewport (<= 768px)
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    let wasNarrow = isNarrowViewport();
    if (wasNarrow) {
      setIsOutlineOpen(false);
    }

    const syncNarrowState = (isNarrow: boolean) => {
      if (isNarrow && !wasNarrow) {
        setIsOutlineOpen(false);
      }
      wasNarrow = isNarrow;
    };

    const mediaQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia(NARROW_VIEWPORT_MEDIA_QUERY)
        : null;

    const handleMediaChange = (event: MediaQueryListEvent) => {
      syncNarrowState(event.matches);
    };

    const handleResize = () => {
      syncNarrowState(isNarrowViewport());
    };

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", handleMediaChange);
      } else if (typeof mediaQuery.addListener === "function") {
        mediaQuery.addListener(handleMediaChange);
      }
    }
    window.addEventListener("resize", handleResize);

    return () => {
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === "function") {
          mediaQuery.removeEventListener("change", handleMediaChange);
        } else if (typeof mediaQuery.removeListener === "function") {
          mediaQuery.removeListener(handleMediaChange);
        }
      }
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Sync system color-scheme preference
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Apply settings (typography, layout, zoom) and persist to localStorage
  useEffect(() => {
    applySettingsToDocument(settings);
    document.documentElement.style.setProperty(
      "--app-zoom",
      String(settings.zoom / 100),
    );
    saveSettings(settings);
  }, [settings]);

  // Apply data-theme="light" | "dark" on document.documentElement
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolvedTheme);
  }, [resolvedTheme]);

  // Apply lang attribute on document.documentElement
  useEffect(() => {
    document.documentElement.lang = resolvedLanguage;
  }, [resolvedLanguage]);

  // On first launch (no saved settings yet), apply language chosen in Windows installer if present
  useEffect(() => {
    if (!isTauriRuntime() || hasSavedSettingsOnBootRef.current) {
      return;
    }
    let cancelled = false;
    void invoke<string | null>("get_installed_language")
      .then((installedLang) => {
        if (
          !cancelled &&
          typeof installedLang === "string" &&
          Object.prototype.hasOwnProperty.call(TRANSLATIONS, installedLang)
        ) {
          setSettings((prev) => {
            const next = normalizeSettings({
              ...prev,
              language: installedLang as LanguageSetting,
            });
            return prev.language === next.language ? prev : next;
          });
        }
      })
      .catch(() => {
        // Ignore if command is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Clear transient status banner
  useEffect(() => {
    if (!statusMessage) {
      return;
    }
    const timer = window.setTimeout(() => setStatusMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  // Close export dropdown on outside click or Escape
  useEffect(() => {
    if (!isExportMenuOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setIsExportMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsExportMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExportMenuOpen]);

  useEffect(() => {
    if (!activeTab) {
      setIsExportMenuOpen(false);
    }
  }, [activeTab]);

  // Open a Markdown file by filesystem path via Tauri command
  const openMarkdownPath = useCallback(
    async (filePath: string) => {
      try {
        const payload = await invoke<FilePayload>("read_markdown_file", {
          path: filePath,
        });
        openFile({
          path: payload.path,
          name: payload.name,
          content: payload.content,
          dir: payload.dir,
          mode: settingsRef.current.defaultMode,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        setStatusMessage(tRef.current.status.couldNotOpenFile(message));
      }
    },
    [openFile],
  );

  // On mount, fetch initial CLI/associated files and restore saved tabs if enabled
  useEffect(() => {
    let cancelled = false;

    async function loadInitialFiles() {
      if (!cancelled && settingsRef.current.restoreTabs && isTauriRuntime()) {
        const savedPaths = loadRestoredTabPaths();
        for (const filePath of savedPaths) {
          if (cancelled) {
            break;
          }
          await openMarkdownPath(filePath);
        }
      }

      try {
        const initialPaths = await invoke<string[]>("get_initial_files");
        if (!cancelled && Array.isArray(initialPaths)) {
          for (const filePath of initialPaths) {
            if (cancelled) {
              break;
            }
            await openMarkdownPath(filePath);
          }
        }
      } catch {
        // Running outside Tauri (browser / test environment)
      }

      if (!cancelled) {
        hasRestoredTabsRef.current = true;
      }
    }

    void loadInitialFiles();
    return () => {
      cancelled = true;
    };
  }, [openMarkdownPath]);

  // Persist open tab file paths when restoreTabs is enabled
  useEffect(() => {
    if (!hasRestoredTabsRef.current) {
      return;
    }
    if (settings.restoreTabs) {
      const openPaths = tabs
        .map((tab) => tab.path)
        .filter((filePath): filePath is string => Boolean(filePath));
      saveRestoredTabPaths(openPaths);
    } else {
      clearRestoredTabPaths();
    }
  }, [tabs, settings.restoreTabs]);

  // Manage Tauri file watchers for open tabs when liveReload is enabled
  useEffect(() => {
    if (!isTauriRuntime()) {
      return;
    }

    const desiredPaths = settings.liveReload
      ? new Set(
          tabs
            .map((tab) => tab.path)
            .filter((filePath): filePath is string => Boolean(filePath)),
        )
      : new Set<string>();

    for (const filePath of desiredPaths) {
      if (!watchedPathsRef.current.has(filePath)) {
        watchedPathsRef.current.add(filePath);
        void invoke("watch_file", { path: filePath }).catch(() => {
          watchedPathsRef.current.delete(filePath);
        });
      }
    }

    for (const filePath of Array.from(watchedPathsRef.current)) {
      if (!desiredPaths.has(filePath)) {
        watchedPathsRef.current.delete(filePath);
        void invoke("unwatch_file", { path: filePath }).catch(() => {});
      }
    }
  }, [tabs, settings.liveReload]);

  // Clean up all file watchers on unmount
  useEffect(() => {
    return () => {
      if (!isTauriRuntime()) {
        return;
      }
      for (const filePath of Array.from(watchedPathsRef.current)) {
        void invoke("unwatch_file", { path: filePath }).catch(() => {});
      }
      watchedPathsRef.current.clear();
    };
  }, []);

  // Listen for Tauri "file-changed" events when liveReload is enabled
  useEffect(() => {
    if (!isTauriRuntime() || !settings.liveReload) {
      return;
    }

    let unlisten: (() => void) | undefined;
    let cancelled = false;

    void listen<FileChangedPayload>("file-changed", (event) => {
      if (cancelled) {
        return;
      }
      const changedPath = event.payload?.path;
      if (!changedPath) {
        return;
      }

      const normalizedChanged = normalizePathForCompare(changedPath);
      const matchingTabs = tabsRef.current.filter(
        (tab) =>
          tab.path !== null &&
          (tab.path === changedPath ||
            normalizePathForCompare(tab.path) === normalizedChanged),
      );

      if (matchingTabs.length === 0) {
        return;
      }

      void invoke<FilePayload>("read_markdown_file", { path: changedPath })
        .then((payload) => {
          if (cancelled) {
            return;
          }
          for (const tab of matchingTabs) {
            const latestTab =
              tabsRef.current.find((item) => item.id === tab.id) ?? tab;
            const resolution = resolveExternalChange(latestTab, payload.content);
            if (resolution === "AUTO_RELOAD") {
              updateContent(latestTab.id, payload.content);
              markSaved(latestTab.id);
              clearPendingDiskChange(latestTab.id);
            } else if (resolution === "SHOW_CONFLICT") {
              setPendingDiskChanges((prev) => ({
                ...prev,
                [latestTab.id]: payload.content,
              }));
            } else {
              clearPendingDiskChange(latestTab.id);
            }
          }
        })
        .catch(() => {
          // Ignore transient read errors during atomic editor saves
        });
    })
      .then((fn) => {
        if (cancelled) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(() => {
        // Ignore if event listener is unavailable
      });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [settings.liveReload, updateContent, markSaved, clearPendingDiskChange]);

  // Tauri native drag-and-drop listener
  useEffect(() => {
    if (!isTauriRuntime()) {
      return;
    }
    let unlisten: (() => void) | undefined;
    let cancelled = false;

    void getCurrentWebview()
      .onDragDropEvent((event) => {
        if (cancelled) {
          return;
        }
        const payload = event.payload;
        if (payload.type === "enter" || payload.type === "over") {
          setIsDragOver(true);
        } else if (payload.type === "leave") {
          setIsDragOver(false);
        } else if (payload.type === "drop") {
          setIsDragOver(false);
          const mdPaths = payload.paths.filter(isMarkdownFileName);
          for (const filePath of mdPaths) {
            void openMarkdownPath(filePath);
          }
        }
      })
      .then((fn) => {
        if (cancelled) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(() => {
        // Ignore if drag-drop listener is unavailable
      });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, [openMarkdownPath]);

  // Reveal Tauri window after first frame (with 600ms fallback) to avoid white flash
  useEffect(() => {
    if (!isTauriRuntime()) {
      return;
    }
    return scheduleTauriWindowShow(() => getCurrentWindow().show());
  }, []);

  // Silent startup update check ~2.5s after mount when enabled
  useEffect(() => {
    if (
      hasRunStartupUpdateCheckRef.current ||
      !settings.checkUpdatesOnStartup ||
      !isTauriRuntime()
    ) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      hasRunStartupUpdateCheckRef.current = true;
      void checkForAppUpdate({ respectSkipped: true }).then((result) => {
        if (cancelled) {
          return;
        }
        if (result.status === "available") {
          setAvailableUpdate(result.update);
          setUpdateInstallError(null);
        }
      });
    }, STARTUP_UPDATE_CHECK_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [settings.checkUpdatesOnStartup]);

  // Guard window close in Tauri when any tab has unsaved changes
  useEffect(() => {
    if (!isTauriRuntime()) {
      return;
    }
    let unlisten: (() => void) | undefined;
    let cancelled = false;

    void getCurrentWindow()
      .onCloseRequested((event) => {
        if (cancelled) {
          return;
        }
        if (tabsRef.current.some((tab) => tab.isDirty)) {
          event.preventDefault();
          setIsPendingExit(true);
        }
      })
      .then((fn) => {
        if (cancelled) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(() => {
        // Ignore if close listener is unavailable
      });

    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  // Warn before unloading in browser/webview when any tab has unsaved changes
  const hasDirtyTabs = tabs.some((tab) => tab.isDirty);
  useEffect(() => {
    if (!hasDirtyTabs) {
      return;
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasDirtyTabs]);

  // Open file picker (Tauri dialog or browser <input type="file"> fallback)
  const handleOpenFilePicker = useCallback(async () => {
    if (isTauriRuntime()) {
      try {
        const selected = await openDialog({
          filters: [{ name: "Markdown", extensions: ["md", "markdown"] }],
          multiple: true,
        });
        if (!selected) {
          return;
        }
        const paths = Array.isArray(selected) ? selected : [selected];
        for (const filePath of paths) {
          if (typeof filePath === "string") {
            await openMarkdownPath(filePath);
          }
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        setStatusMessage(tRef.current.status.fileOpenFailed(message));
      }
      return;
    }

    fileInputRef.current?.click();
  }, [openMarkdownPath]);

  const handleBrowserFileInput = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) {
        return;
      }
      for (const file of Array.from(files)) {
        if (!isMarkdownFileName(file.name)) {
          continue;
        }
        try {
          const content = await readBrowserFile(file);
          openFile({
            path: null,
            name: file.name,
            content,
            mode: settingsRef.current.defaultMode,
          });
        } catch {
          setStatusMessage(tRef.current.status.couldNotReadFile(file.name));
        }
      }
    },
    [openFile],
  );

  // Save active tab (or specific tab), optionally prompting for a new path (Save As)
  const handleSaveTab = useCallback(
    async (tab: TabItem | null, forceSaveAs = false): Promise<boolean> => {
      if (!tab) {
        return false;
      }

      if (!isTauriRuntime()) {
        markSaved(tab.id);
        clearPendingDiskChange(tab.id);
        setStatusMessage(tRef.current.status.savedFile(tab.name));
        return true;
      }

      try {
        let targetPath = tab.path;
        if (!targetPath || forceSaveAs) {
          const chosen = await saveDialog({
            defaultPath: tab.path ?? tab.name,
            filters: [{ name: "Markdown", extensions: ["md", "markdown"] }],
          });
          if (!chosen) {
            return false;
          }
          targetPath = chosen;
        }

        await invoke("write_markdown_file", {
          path: targetPath,
          content: tab.content,
        });
        markSaved(
          tab.id,
          targetPath,
          extractFileName(targetPath),
          extractDir(targetPath),
        );
        clearPendingDiskChange(tab.id);
        setStatusMessage(
          tRef.current.status.savedFile(extractFileName(targetPath)),
        );
        return true;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        setStatusMessage(tRef.current.status.saveFailed(message));
        return false;
      }
    },
    [markSaved, clearPendingDiskChange],
  );

  // Save all dirty tabs that have a disk path (plus active dirty untitled tab via Save As)
  const handleSaveAllTabs = useCallback(async () => {
    const result = await saveAllDirtyTabs({
      tabs: tabsRef.current,
      activeTabId,
      saveTab: handleSaveTab,
    });
    if (result.failedCount === 0 && result.savedTabs.length > 1) {
      setStatusMessage(
        tRef.current.status.savedMultiple(result.savedTabs.length),
      );
    }
  }, [activeTabId, handleSaveTab]);

  // Debounced auto-save when enabled for dirty tabs that already have a file path
  useEffect(() => {
    if (!settings.autoSave || !activeTab?.isDirty || !activeTab.path) {
      return;
    }
    const tabToSave = activeTab;
    const timer = window.setTimeout(() => {
      void handleSaveTab(tabToSave);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [
    settings.autoSave,
    activeTab,
    activeTab?.id,
    activeTab?.content,
    activeTab?.isDirty,
    activeTab?.path,
    handleSaveTab,
  ]);

  useEffect(() => {
    saveOutlineWidth(outlineWidth);
  }, [outlineWidth]);

  const handleRequestCloseTab = useCallback(
    (id: string) => {
      const result = closeTabById(id, false);
      if (result.needsConfirm) {
        setPendingCloseTabId(id);
      } else {
        clearPendingDiskChange(id);
      }
    },
    [closeTabById, clearPendingDiskChange],
  );

  const forceCloseAllTabs = useCallback(() => {
    for (const tab of [...tabsRef.current]) {
      closeTabById(tab.id, true);
      clearPendingDiskChange(tab.id);
    }
  }, [closeTabById, clearPendingDiskChange]);

  const handleRequestCloseAllTabs = useCallback(() => {
    if (tabsRef.current.length === 0) {
      return;
    }
    if (tabsRef.current.some((tab) => tab.isDirty)) {
      setIsPendingCloseAll(true);
    } else {
      forceCloseAllTabs();
    }
  }, [forceCloseAllTabs]);

  const handleSaveAllAndClose = useCallback(async () => {
    const dirtyTabs = tabsRef.current.filter((tab) => tab.isDirty);
    let allSaved = true;
    for (const tab of dirtyTabs) {
      const saved = await handleSaveTab(tab);
      if (saved) {
        closeTabById(tab.id, true);
        clearPendingDiskChange(tab.id);
      } else {
        allSaved = false;
      }
    }
    if (allSaved) {
      forceCloseAllTabs();
    } else {
      for (const tab of [...tabsRef.current]) {
        if (!tab.isDirty) {
          closeTabById(tab.id, true);
          clearPendingDiskChange(tab.id);
        }
      }
    }
    setIsPendingCloseAll(false);
  }, [handleSaveTab, closeTabById, clearPendingDiskChange, forceCloseAllTabs]);

  const handleToggleTheme = useCallback(() => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    setSettings((prev) => ({
      ...prev,
      theme: nextTheme,
    }));
  }, [resolvedTheme]);

  const handleChangeZoom = useCallback((nextZoom: number) => {
    setSettings((prev) => ({
      ...prev,
      zoom: clampZoom(nextZoom),
    }));
  }, []);

  const handleOpenSearch = useCallback(() => {
    if (!activeTab) {
      return;
    }
    setIsSearchOpen(true);
    setSearchFocusTrigger((prev) => prev + 1);
  }, [activeTab]);

  const handleToggleSearch = useCallback(() => {
    if (!activeTab) {
      return;
    }
    setIsSearchOpen((prev) => {
      if (!prev) {
        setSearchFocusTrigger((n) => n + 1);
      }
      return !prev;
    });
  }, [activeTab]);

  const handleCloseSearch = useCallback(() => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setSearchMatchCount(0);
    setActiveMatchIndex(0);
  }, []);

  const handleSearchNext = useCallback(() => {
    if (searchMatchCount === 0) {
      return;
    }
    setActiveMatchIndex((prev) => (prev + 1) % searchMatchCount);
  }, [searchMatchCount]);

  const handleSearchPrev = useCallback(() => {
    if (searchMatchCount === 0) {
      return;
    }
    setActiveMatchIndex(
      (prev) => (prev - 1 + searchMatchCount) % searchMatchCount,
    );
  }, [searchMatchCount]);

  const handleQueryChange = useCallback((nextQuery: string) => {
    setSearchQuery(nextQuery);
    setActiveMatchIndex(0);
  }, []);

  const handleSelectHeading = useCallback((id: string) => {
    setActiveHeadingId(id);
    setScrollToHeadingRequest((prev) => ({
      id,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleSettingsClick = useCallback(() => {
    if (onOpenSettings) {
      onOpenSettings();
    }
    setIsSettingsOpen(true);
  }, [onOpenSettings]);

  const handleCheckForUpdates = useCallback(async () => {
    if (isCheckingForUpdates) {
      return;
    }
    setIsCheckingForUpdates(true);
    setUpdateCheckStatus(tRef.current.status.checkingUpdates);
    try {
      const result = await checkForAppUpdate({ respectSkipped: false });
      if (result.status === "available") {
        setAvailableUpdate(result.update);
        setUpdateInstallError(null);
        setUpdateCheckStatus(
          tRef.current.status.updateAvailable(
            formatUpdateVersion(result.update.version),
          ),
        );
      } else if (result.status === "up-to-date") {
        setUpdateCheckStatus(tRef.current.status.upToDate);
      } else if (result.status === "unavailable") {
        setUpdateCheckStatus(tRef.current.status.updatesDesktopOnly);
      } else if (result.status === "error") {
        setUpdateCheckStatus(
          tRef.current.status.updateCheckFailed(result.message),
        );
      }
    } finally {
      setIsCheckingForUpdates(false);
    }
  }, [isCheckingForUpdates]);

  const handleUpdateAndRestart = useCallback(async () => {
    if (!availableUpdate || isInstallingUpdate) {
      return;
    }
    setIsInstallingUpdate(true);
    setUpdateInstallError(null);
    try {
      await availableUpdate.install();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setUpdateInstallError(tRef.current.status.updateFailed(message));
      setIsInstallingUpdate(false);
    }
  }, [availableUpdate, isInstallingUpdate]);

  const handleDownloadUpdate = useCallback(async () => {
    if (!availableUpdate) {
      return;
    }
    setUpdateInstallError(null);
    try {
      await availableUpdate.downloadManually();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setUpdateInstallError(
        tRef.current.status.couldNotOpenDownload(message),
      );
    }
  }, [availableUpdate]);

  const handleLaterUpdate = useCallback(() => {
    setIsUpdatePromptOpen(false);
    setUpdateInstallError(null);
  }, []);

  const handleSkipUpdateVersion = useCallback(() => {
    if (availableUpdate) {
      setSkippedUpdateVersion(availableUpdate.version);
    }
    setAvailableUpdate(null);
    setIsUpdatePromptOpen(false);
    setUpdateInstallError(null);
  }, [availableUpdate]);

  const handleExportHtml = useCallback(async () => {
    if (!activeTab) {
      return;
    }
    setIsExportMenuOpen(false);

    try {
      const rendered = await renderMarkdown(activeTab.content, {
        baseDir: activeTab.dir,
      });

      let bodyHtml = rendered.html;
      if (rendered.hasMermaid && typeof document !== "undefined") {
        const tempContainer = document.createElement("div");
        tempContainer.innerHTML = rendered.html;

        const targetMermaids = Array.from(
          tempContainer.querySelectorAll<HTMLElement>(".mermaid"),
        );
        const liveMermaids = Array.from(
          document.querySelectorAll<HTMLElement>(".reader-article .mermaid"),
        );

        let copiedFromLive =
          targetMermaids.length > 0 &&
          liveMermaids.length === targetMermaids.length;

        if (copiedFromLive) {
          for (let i = 0; i < targetMermaids.length; i += 1) {
            const liveSvg = liveMermaids[i].querySelector("svg");
            if (!liveSvg) {
              copiedFromLive = false;
              break;
            }
            targetMermaids[i].innerHTML = liveSvg.outerHTML;
          }
        }

        if (!copiedFromLive) {
          tempContainer.innerHTML = rendered.html;
          tempContainer.style.position = "fixed";
          tempContainer.style.left = "-99999px";
          tempContainer.style.top = "0";
          tempContainer.style.visibility = "hidden";
          document.body.appendChild(tempContainer);
          try {
            await renderMermaidDiagrams(tempContainer, resolvedTheme);
          } finally {
            tempContainer.remove();
          }
        }

        bodyHtml = tempContainer.innerHTML;
      }

      const baseName = stripMarkdownExtension(activeTab.name);
      const html = buildStandaloneHtml({
        title: baseName,
        bodyHtml,
        theme: resolvedTheme,
        themeCss: themesCssRaw,
        markdownCss: [markdownCssRaw, katexCssRaw].join("\n"),
      });

      if (isTauriRuntime()) {
        const chosen = await saveDialog({
          defaultPath: `${baseName}.html`,
          filters: [{ name: "HTML", extensions: ["html", "htm"] }],
        });
        if (!chosen) {
          return;
        }
        await invoke("write_markdown_file", {
          path: chosen,
          content: html,
        });
        setStatusMessage(
          tRef.current.status.exportedFile(extractFileName(chosen)),
        );
      } else {
        const blob = new Blob([html], { type: "text/html;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${baseName}.html`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        setStatusMessage(
          tRef.current.status.exportedFile(`${baseName}.html`),
        );
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      setStatusMessage(tRef.current.status.exportHtmlFailed(message));
    }
  }, [activeTab, resolvedTheme]);

  const handleExportPdf = useCallback(() => {
    if (!activeTab) {
      return;
    }
    setIsExportMenuOpen(false);
    window.print();
  }, [activeTab]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "o" && event.shiftKey) {
        event.preventDefault();
        if (activeTab) {
          setIsOutlineOpen((prev) => !prev);
        }
        return;
      }

      if (key === "o" && !event.shiftKey) {
        event.preventDefault();
        void handleOpenFilePicker();
        return;
      }

      if (key === "s") {
        event.preventDefault();
        if (event.shiftKey) {
          if (activeTab) {
            void handleSaveTab(activeTab, true);
          }
        } else {
          void handleSaveAllTabs();
        }
        return;
      }

      if (key === "=" || key === "+" || event.code === "NumpadAdd") {
        event.preventDefault();
        setSettings((prev) => ({
          ...prev,
          zoom: clampZoom(prev.zoom + ZOOM_STEP),
        }));
        return;
      }

      if (key === "-" || key === "_" || event.code === "NumpadSubtract") {
        event.preventDefault();
        setSettings((prev) => ({
          ...prev,
          zoom: clampZoom(prev.zoom - ZOOM_STEP),
        }));
        return;
      }

      if (key === "0" || event.code === "Numpad0") {
        event.preventDefault();
        setSettings((prev) => ({
          ...prev,
          zoom: 100,
        }));
        return;
      }

      if (key === "e") {
        event.preventDefault();
        if (activeTab) {
          cycleMode(activeTab.id);
        }
        return;
      }

      if (key === "f") {
        event.preventDefault();
        handleOpenSearch();
        return;
      }

      if (key === "w") {
        event.preventDefault();
        if (activeTab) {
          handleRequestCloseTab(activeTab.id);
        }
        return;
      }

      if (key === ",") {
        event.preventDefault();
        handleSettingsClick();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeTab,
    handleOpenFilePicker,
    handleOpenSearch,
    handleRequestCloseTab,
    handleSaveAllTabs,
    handleSaveTab,
    handleSettingsClick,
    cycleMode,
  ]);

  // Ctrl/Cmd + Mouse Wheel zoom scoped to the document stage
  useEffect(() => {
    const handleWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }
      if (
        !(event.target instanceof Element) ||
        !event.target.closest(".document-stage")
      ) {
        return;
      }
      event.preventDefault();
      if (event.deltaY < 0) {
        setSettings((prev) => ({
          ...prev,
          zoom: clampZoom(prev.zoom + ZOOM_STEP),
        }));
      } else if (event.deltaY > 0) {
        setSettings((prev) => ({
          ...prev,
          zoom: clampZoom(prev.zoom - ZOOM_STEP),
        }));
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => window.removeEventListener("wheel", handleWheel);
  }, []);

  // HTML5 Drag & Drop fallback handlers
  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget === event.target) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      void handleBrowserFileInput(event.dataTransfer.files);
    }
  };

  const pendingCloseTab =
    pendingCloseTabId !== null
      ? tabs.find((tab) => tab.id === pendingCloseTabId) ?? null
      : null;

  const resolvedExportMenuSlot: ReactNode =
    exportMenuSlot ?? (
      <div ref={exportMenuRef} style={exportMenuContainerStyle}>
        <button
          type="button"
          className={`toolbar-btn${isExportMenuOpen ? " is-active" : ""}`}
          onClick={() => setIsExportMenuOpen((prev) => !prev)}
          disabled={!activeTab}
          aria-haspopup="menu"
          aria-expanded={isExportMenuOpen}
          aria-label={t.toolbar.exportAria}
          title={t.toolbar.exportTitle}
        >
          <Download size={16} aria-hidden="true" />
          <span className="toolbar-label">{t.toolbar.export}</span>
        </button>

        {isExportMenuOpen && activeTab && (
          <div
            role="menu"
            aria-label={t.toolbar.exportOptionsAria}
            style={exportMenuDropdownStyle}
          >
            <button
              type="button"
              role="menuitem"
              style={exportMenuItemStyle}
              onClick={() => void handleExportHtml()}
            >
              <FileCode size={15} aria-hidden="true" />
              <span>{t.toolbar.exportHtml}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              style={exportMenuItemStyle}
              onClick={handleExportPdf}
            >
              <Printer size={15} aria-hidden="true" />
              <span>{t.toolbar.exportPdf}</span>
            </button>
          </div>
        )}
      </div>
    );

  const readerViewElement = activeTab ? (
    <ReaderView
      tab={activeTab}
      resolvedTheme={resolvedTheme}
      openExternalLinks={settings.openExternalLinks}
      searchQuery={isSearchOpen ? searchQuery : ""}
      activeMatchIndex={activeMatchIndex}
      scrollToHeadingRequest={scrollToHeadingRequest}
      onHeadingsChange={setHeadings}
      onSearchMatchesChange={setSearchMatchCount}
      onScrollTopChange={(top) => updateScrollTop(activeTab.id, top)}
    />
  ) : null;

  return (
    <div
      className="app-shell"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.markdown,text/markdown"
        multiple
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          void handleBrowserFileInput(event.target.files);
          event.target.value = "";
        }}
      />

      <Toolbar
        hasActiveTab={activeTab !== null}
        isDirty={hasDirtyTabs}
        mode={activeTab?.mode ?? "reader"}
        isOutlineOpen={isOutlineOpen && activeTab !== null}
        isSearchOpen={isSearchOpen && activeTab !== null}
        resolvedTheme={resolvedTheme}
        themePreference={themePreference}
        zoom={settings.zoom}
        language={resolvedLanguage}
        onChangeZoom={handleChangeZoom}
        onOpenFile={() => void handleOpenFilePicker()}
        onSaveFile={() => void handleSaveAllTabs()}
        onSelectMode={(nextMode) => {
          if (activeTab) {
            setMode(activeTab.id, nextMode);
          }
        }}
        onToggleMode={() => {
          if (activeTab) {
            cycleMode(activeTab.id);
          }
        }}
        onToggleOutline={() => setIsOutlineOpen((prev) => !prev)}
        onToggleSearch={handleToggleSearch}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={handleSettingsClick}
        exportMenuSlot={resolvedExportMenuSlot}
        availableUpdateVersion={availableUpdate?.version ?? null}
        onOpenUpdatePrompt={() => setIsUpdatePromptOpen(true)}
      />

      <TabBar
        tabs={tabs}
        activeTabId={activeTabId}
        language={resolvedLanguage}
        onSelectTab={selectTab}
        onCloseTab={handleRequestCloseTab}
        onReorderTab={reorderTab}
        onTabContextMenu={(tab, position) => {
          setContextMenu({
            x: position.x,
            y: position.y,
            items: buildTabContextMenuItems(
              tab,
              {
                isTauri: isTauriRuntime(),
                revealInFolder: (targetPath) => {
                  void invoke("reveal_in_folder", { path: targetPath }).catch(
                    (err: unknown) => {
                      setStatusMessage(
                        err instanceof Error
                          ? err.message
                          : tRef.current.status.failedOpenFolder(String(err)),
                      );
                    },
                  );
                },
                copyPath: (targetPath) => {
                  const writePromise =
                    navigator.clipboard?.writeText(targetPath);
                  if (writePromise) {
                    void writePromise.catch((err: unknown) => {
                      setStatusMessage(
                        err instanceof Error
                          ? err.message
                          : tRef.current.status.failedCopyPath(String(err)),
                      );
                    });
                  }
                },
                onCloseTab: handleRequestCloseTab,
                onCloseAllTabs: handleRequestCloseAllTabs,
              },
              resolvedLanguage,
            ),
          });
        }}
      />

      {statusMessage && (
        <div className="app-status-banner" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      <main className="app-workspace">
        {activeTab ? (
          <>
            <OutlineSidebar
              headings={headings}
              activeHeadingId={activeHeadingId}
              isOpen={isOutlineOpen}
              language={resolvedLanguage}
              width={outlineWidth}
              onWidthChange={setOutlineWidth}
              onSelectHeading={handleSelectHeading}
              onClose={() => setIsOutlineOpen(false)}
            />

            <div className="document-stage">
              {pendingDiskChanges[activeTab.id] !== undefined && (
                <ConflictBanner
                  fileName={activeTab.name}
                  language={resolvedLanguage}
                  onReload={() => {
                    const diskContent = pendingDiskChanges[activeTab.id];
                    if (diskContent !== undefined) {
                      updateContent(activeTab.id, diskContent);
                      markSaved(activeTab.id);
                      clearPendingDiskChange(activeTab.id);
                      setStatusMessage(
                        tRef.current.status.reloadedFromDisk(activeTab.name),
                      );
                    }
                  }}
                  onDismiss={() => clearPendingDiskChange(activeTab.id)}
                />
              )}

              <SearchBar
                isOpen={isSearchOpen}
                query={searchQuery}
                matchCount={searchMatchCount}
                activeMatchIndex={activeMatchIndex}
                focusTrigger={searchFocusTrigger}
                language={resolvedLanguage}
                onQueryChange={handleQueryChange}
                onNext={handleSearchNext}
                onPrev={handleSearchPrev}
                onClose={handleCloseSearch}
              />

              <div
                className={`document-panes${
                  activeTab.mode === "split" && renderSplitEditor
                    ? " is-split"
                    : ""
                }`}
              >
                {activeTab.mode === "split" ? (
                  renderSplitEditor ? (
                    <>
                      <section
                        className="split-editor-slot"
                        aria-label={t.panes.markdownEditorAria}
                      >
                        {renderSplitEditor({
                          tab: activeTab,
                          resolvedTheme,
                          onChange: (next) => updateContent(activeTab.id, next),
                          onSave: () => void handleSaveAllTabs(),
                        })}
                      </section>

                      <section
                        className="reader-pane"
                        aria-label={t.panes.renderedDocumentAria}
                      >
                        {readerViewElement}
                      </section>
                    </>
                  ) : (
                    <SplitEditor
                      content={activeTab.content}
                      theme={resolvedTheme}
                      lineNumbers={settings.lineNumbers}
                      wordWrap={settings.wordWrap}
                      tabSize={settings.tabSize}
                      onChange={(next) => updateContent(activeTab.id, next)}
                      onSave={() => void handleSaveAllTabs()}
                      readerElement={readerViewElement}
                    />
                  )
                ) : activeTab.mode === "rich" ? (
                  <section
                    className="rich-editor-pane"
                    aria-label={t.panes.richEditorAria}
                  >
                    <RichEditor
                      key={activeTab.id}
                      content={activeTab.content}
                      zoom={settings.zoom}
                      language={resolvedLanguage}
                      onChange={(next) => updateContent(activeTab.id, next)}
                      onSave={() => void handleSaveAllTabs()}
                    />
                  </section>
                ) : (
                  <section
                    className="reader-pane"
                    aria-label={t.panes.renderedDocumentAria}
                  >
                    {readerViewElement}
                  </section>
                )}
              </div>
            </div>
          </>
        ) : (
          <section className="welcome-stage" aria-label={t.welcome.ariaLabel}>
            <div className="welcome-card">
              <div className="welcome-header">
                <FileText size={32} className="welcome-icon" aria-hidden="true" />
                <h1 className="welcome-title">{t.welcome.title}</h1>
                <p className="welcome-subtitle">{t.welcome.subtitle}</p>
              </div>

              <div className="welcome-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => void handleOpenFilePicker()}
                >
                  <FolderOpen size={16} aria-hidden="true" />
                  <span>{t.welcome.openFile}</span>
                  <kbd className="kbd-badge">Ctrl+O</kbd>
                </button>

                <div className="welcome-drop-hint">
                  <Upload size={15} aria-hidden="true" />
                  <span>
                    {t.welcome.dropHintBefore} <code>.md</code> /{" "}
                    <code>.markdown</code> {t.welcome.dropHintAfter}
                  </span>
                </div>
              </div>

              {recentFiles.length > 0 && (
                <div className="welcome-recent">
                  <div className="welcome-recent-header">
                    <span className="welcome-recent-title">
                      <Clock size={14} aria-hidden="true" />
                      {t.welcome.recentFiles}
                    </span>
                    <button
                      type="button"
                      className="text-action-btn"
                      onClick={clearRecent}
                    >
                      {t.welcome.clear}
                    </button>
                  </div>
                  <ul className="welcome-recent-list">
                    {recentFiles.map((file) => (
                      <li
                        key={file.path}
                        className="welcome-recent-item"
                        onContextMenu={(event) => {
                          event.preventDefault();
                          setContextMenu({
                            x: event.clientX,
                            y: event.clientY,
                            items: buildRecentFileContextMenuItems(
                              file.path,
                              {
                                isTauri: isTauriRuntime(),
                                revealInFolder: (targetPath) => {
                                  void invoke("reveal_in_folder", {
                                    path: targetPath,
                                  }).catch((err: unknown) => {
                                    setStatusMessage(
                                      err instanceof Error
                                        ? err.message
                                        : tRef.current.status.failedOpenFolder(
                                            String(err),
                                          ),
                                    );
                                  });
                                },
                                copyPath: (targetPath) => {
                                  const writePromise =
                                    navigator.clipboard?.writeText(targetPath);
                                  if (writePromise) {
                                    void writePromise.catch((err: unknown) => {
                                      setStatusMessage(
                                        err instanceof Error
                                          ? err.message
                                          : tRef.current.status.failedCopyPath(
                                              String(err),
                                            ),
                                      );
                                    });
                                  }
                                },
                              },
                              resolvedLanguage,
                            ),
                          });
                        }}
                      >
                        <button
                          type="button"
                          className="welcome-recent-btn"
                          onClick={() => void openMarkdownPath(file.path)}
                          title={file.path}
                        >
                          <span className="welcome-recent-name">
                            {file.name}
                          </span>
                          <span className="welcome-recent-path">
                            {file.path}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="welcome-recent-remove"
                          aria-label={t.welcome.removeFromRecentAria(file.name)}
                          title={t.welcome.removeFromRecentTitle}
                          onClick={() => removeRecent(file.path)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {isDragOver && (
        <div className="drop-overlay" aria-live="assertive">
          <div className="drop-overlay-card">
            <Upload size={28} aria-hidden="true" />
            <p>{t.welcome.dropOverlay}</p>
          </div>
        </div>
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        language={resolvedLanguage}
        onChange={setSettings}
        onClose={() => setIsSettingsOpen(false)}
        onReset={() => setSettings({ ...DEFAULT_SETTINGS })}
        onCheckForUpdates={() => void handleCheckForUpdates()}
        updateCheckStatus={updateCheckStatus}
        isCheckingForUpdates={isCheckingForUpdates}
        hasAvailableUpdate={availableUpdate !== null}
        onOpenUpdatePrompt={() => {
          setIsSettingsOpen(false);
          setIsUpdatePromptOpen(true);
        }}
      />

      {availableUpdate && isUpdatePromptOpen && (
        <UpdatePrompt
          version={availableUpdate.version}
          body={availableUpdate.body}
          isSelfUpdatable={availableUpdate.isSelfUpdatable}
          isInstalling={isInstallingUpdate}
          errorMessage={updateInstallError}
          language={resolvedLanguage}
          onUpdateAndRestart={() => void handleUpdateAndRestart()}
          onDownloadUpdate={() => void handleDownloadUpdate()}
          onLater={handleLaterUpdate}
          onSkipVersion={handleSkipUpdateVersion}
        />
      )}

      {isPendingExit && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-exit-dialog-title"
        >
          <div className="modal-card">
            <h2 id="unsaved-exit-dialog-title" className="modal-title">
              {t.dialogs.unsavedTitle}
            </h2>
            <p className="modal-body">
              {t.dialogs.exitBody(tabs.filter((tab) => tab.isDirty).length)}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsPendingExit(false)}
              >
                {t.dialogs.cancel}
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  setIsPendingExit(false);
                  if (isTauriRuntime()) {
                    void getCurrentWindow().destroy();
                  }
                }}
              >
                {t.dialogs.discardAllAndExit}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingCloseTab && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-dialog-title"
        >
          <div className="modal-card">
            <h2 id="unsaved-dialog-title" className="modal-title">
              {t.dialogs.unsavedTitle}
            </h2>
            <p className="modal-body">
              <strong>{pendingCloseTab.name}</strong>{" "}
              {t.dialogs.closeTabBodySuffix}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingCloseTabId(null)}
              >
                {t.dialogs.cancel}
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  closeTabById(pendingCloseTab.id, true);
                  clearPendingDiskChange(pendingCloseTab.id);
                  setPendingCloseTabId(null);
                }}
              >
                {t.dialogs.discardAndClose}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  void handleSaveTab(pendingCloseTab).then((saved) => {
                    if (saved) {
                      closeTabById(pendingCloseTab.id, true);
                      clearPendingDiskChange(pendingCloseTab.id);
                      setPendingCloseTabId(null);
                    }
                  });
                }}
              >
                {t.dialogs.saveAndClose}
              </button>
            </div>
          </div>
        </div>
      )}

      {isPendingCloseAll && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-close-all-dialog-title"
        >
          <div className="modal-card">
            <h2 id="unsaved-close-all-dialog-title" className="modal-title">
              {t.dialogs.unsavedTitle}
            </h2>
            <p className="modal-body">
              {t.dialogs.closeAllBody(tabs.filter((tab) => tab.isDirty).length)}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsPendingCloseAll(false)}
              >
                {t.dialogs.cancel}
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  forceCloseAllTabs();
                  setIsPendingCloseAll(false);
                }}
              >
                {t.dialogs.discardAllAndClose}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  void handleSaveAllAndClose();
                }}
              >
                {t.dialogs.saveAllAndClose}
              </button>
            </div>
          </div>
        </div>
      )}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}
      <StatusBar
        hasActiveTab={Boolean(activeTab)}
        content={activeTab?.content ?? ""}
        zoom={settings.zoom}
        language={resolvedLanguage}
        onChangeZoom={handleChangeZoom}
      />
    </div>
  );
}

export default App;
