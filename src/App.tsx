import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { open as openDialog, save as saveDialog } from "@tauri-apps/plugin-dialog";
import { Clock, FileText, FolderOpen, Trash2, Upload } from "lucide-react";

import "katex/dist/katex.min.css";
import "./styles/themes.css";
import "./styles/markdown.css";
import "./styles/app.css";

import type { HeadingItem } from "./markdown/headings.ts";
import { useTabsStore, type TabItem } from "./state/tabs.ts";
import { OutlineSidebar } from "./components/OutlineSidebar.tsx";
import { ReaderView } from "./components/ReaderView.tsx";
import { SearchBar } from "./components/SearchBar.tsx";
import { TabBar } from "./components/TabBar.tsx";
import { Toolbar, type ThemePreference } from "./components/Toolbar.tsx";

interface FilePayload {
  path: string;
  name: string;
  content: string;
  dir: string;
}

export interface AppProps {
  /** Optional slot for T4 SplitEditor component */
  renderSplitEditor?: (props: {
    tab: TabItem;
    resolvedTheme: "light" | "dark";
    onChange: (content: string) => void;
    onSave: () => void;
  }) => ReactNode;
  /** Optional slot for T5 Export menu */
  exportMenuSlot?: ReactNode;
  /** Optional handler for Settings modal (Ctrl+,) */
  onOpenSettings?: () => void;
}

const THEME_STORAGE_KEY = "md-viewer:theme";

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function isMarkdownFileName(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.endsWith(".md") || lower.endsWith(".markdown");
}

function loadThemePreference(): ThemePreference {
  if (typeof window === "undefined") {
    return "system";
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return "system";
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
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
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
    updateContent,
    markSaved,
    toggleMode,
    updateScrollTop,
    removeRecent,
    clearRecent,
  } = useTabsStore();

  const [themePreference, setThemePreference] =
    useState<ThemePreference>(loadThemePreference);
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(getSystemTheme);
  const resolvedTheme: "light" | "dark" =
    themePreference === "system" ? systemTheme : themePreference;

  const [headings, setHeadings] = useState<HeadingItem[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const [scrollToHeadingRequest, setScrollToHeadingRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);

  const [isOutlineOpen, setIsOutlineOpen] = useState<boolean>(true);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchMatchCount, setSearchMatchCount] = useState<number>(0);
  const [activeMatchIndex, setActiveMatchIndex] = useState<number>(0);
  const [searchFocusTrigger, setSearchFocusTrigger] = useState<number>(0);

  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [pendingCloseTabId, setPendingCloseTabId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // Apply data-theme="light" | "dark" on document.documentElement and persist preference
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolvedTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // Ignore storage errors
    }
  }, [resolvedTheme, themePreference]);

  // Clear transient status banner
  useEffect(() => {
    if (!statusMessage) {
      return;
    }
    const timer = window.setTimeout(() => setStatusMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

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
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        setStatusMessage(`Could not open file: ${message}`);
      }
    },
    [openFile],
  );

  // On mount, fetch initial CLI/associated files from Tauri
  useEffect(() => {
    let cancelled = false;

    async function loadInitialFiles() {
      try {
        const initialPaths = await invoke<string[]>("get_initial_files");
        if (cancelled || !Array.isArray(initialPaths)) {
          return;
        }
        for (const filePath of initialPaths) {
          if (cancelled) {
            break;
          }
          await openMarkdownPath(filePath);
        }
      } catch {
        // Running outside Tauri (browser / test environment)
      }
    }

    void loadInitialFiles();
    return () => {
      cancelled = true;
    };
  }, [openMarkdownPath]);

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
        setStatusMessage(`File open failed: ${message}`);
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
          });
        } catch {
          setStatusMessage(`Could not read ${file.name}`);
        }
      }
    },
    [openFile],
  );

  // Save active tab (or specific tab)
  const handleSaveTab = useCallback(
    async (tab: TabItem | null): Promise<boolean> => {
      if (!tab) {
        return false;
      }

      if (!isTauriRuntime()) {
        markSaved(tab.id);
        setStatusMessage(`Saved ${tab.name}`);
        return true;
      }

      try {
        let targetPath = tab.path;
        if (!targetPath) {
          const chosen = await saveDialog({
            defaultPath: tab.name,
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
        setStatusMessage(`Saved ${extractFileName(targetPath)}`);
        return true;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error);
        setStatusMessage(`Save failed: ${message}`);
        return false;
      }
    },
    [markSaved],
  );

  const handleRequestCloseTab = useCallback(
    (id: string) => {
      const result = closeTabById(id, false);
      if (result.needsConfirm) {
        setPendingCloseTabId(id);
      }
    },
    [closeTabById],
  );

  const handleCycleTheme = useCallback(() => {
    setThemePreference((prev) => {
      if (prev === "light") {
        return "dark";
      }
      if (prev === "dark") {
        return "system";
      }
      return "light";
    });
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
    } else {
      setStatusMessage("Settings panel ready for configuration.");
    }
  }, [onOpenSettings]);

  const handleExportClick = useCallback(() => {
    setStatusMessage("Export menu ready.");
  }, []);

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
        if (activeTab?.isDirty) {
          void handleSaveTab(activeTab);
        }
        return;
      }

      if (key === "e") {
        event.preventDefault();
        if (activeTab) {
          toggleMode(activeTab.id);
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
    handleSaveTab,
    handleSettingsClick,
    toggleMode,
  ]);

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
        isDirty={activeTab?.isDirty ?? false}
        mode={activeTab?.mode ?? "reader"}
        isOutlineOpen={isOutlineOpen && activeTab !== null}
        isSearchOpen={isSearchOpen && activeTab !== null}
        themePreference={themePreference}
        onOpenFile={() => void handleOpenFilePicker()}
        onSaveFile={() => void handleSaveTab(activeTab)}
        onToggleMode={() => {
          if (activeTab) {
            toggleMode(activeTab.id);
          }
        }}
        onToggleOutline={() => setIsOutlineOpen((prev) => !prev)}
        onToggleSearch={handleToggleSearch}
        onCycleTheme={handleCycleTheme}
        onOpenSettings={handleSettingsClick}
        onOpenExport={handleExportClick}
        exportMenuSlot={exportMenuSlot}
      />

      <TabBar
        tabs={tabs}
        activeTabId={activeTabId}
        onSelectTab={selectTab}
        onCloseTab={handleRequestCloseTab}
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
              onSelectHeading={handleSelectHeading}
              onClose={() => setIsOutlineOpen(false)}
            />

            <div className="document-stage">
              <SearchBar
                isOpen={isSearchOpen}
                query={searchQuery}
                matchCount={searchMatchCount}
                activeMatchIndex={activeMatchIndex}
                focusTrigger={searchFocusTrigger}
                onQueryChange={handleQueryChange}
                onNext={handleSearchNext}
                onPrev={handleSearchPrev}
                onClose={handleCloseSearch}
              />

              <div
                className={`document-panes${
                  activeTab.mode === "split" ? " is-split" : ""
                }`}
              >
                {activeTab.mode === "split" && (
                  <section
                    className="split-editor-slot"
                    aria-label="Markdown editor"
                  >
                    {renderSplitEditor ? (
                      renderSplitEditor({
                        tab: activeTab,
                        resolvedTheme,
                        onChange: (next) => updateContent(activeTab.id, next),
                        onSave: () => void handleSaveTab(activeTab),
                      })
                    ) : (
                      <textarea
                        className="split-editor-fallback"
                        value={activeTab.content}
                        onChange={(event) =>
                          updateContent(activeTab.id, event.target.value)
                        }
                        aria-label={`Edit ${activeTab.name}`}
                        spellCheck={false}
                      />
                    )}
                  </section>
                )}

                <section
                  className="reader-pane"
                  aria-label="Rendered Markdown document"
                >
                  <ReaderView
                    tab={activeTab}
                    resolvedTheme={resolvedTheme}
                    searchQuery={isSearchOpen ? searchQuery : ""}
                    activeMatchIndex={activeMatchIndex}
                    scrollToHeadingRequest={scrollToHeadingRequest}
                    onHeadingsChange={setHeadings}
                    onSearchMatchesChange={setSearchMatchCount}
                    onScrollTopChange={(top) =>
                      updateScrollTop(activeTab.id, top)
                    }
                  />
                </section>
              </div>
            </div>
          </>
        ) : (
          <section className="welcome-stage" aria-label="Welcome">
            <div className="welcome-card">
              <div className="welcome-header">
                <FileText size={32} className="welcome-icon" aria-hidden="true" />
                <h1 className="welcome-title">Markdown Viewer</h1>
                <p className="welcome-subtitle">
                  Fast, clean Markdown reading with GFM, math, Mermaid diagrams,
                  and split editing.
                </p>
              </div>

              <div className="welcome-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => void handleOpenFilePicker()}
                >
                  <FolderOpen size={16} aria-hidden="true" />
                  <span>Open File</span>
                  <kbd className="kbd-badge">Ctrl+O</kbd>
                </button>

                <div className="welcome-drop-hint">
                  <Upload size={15} aria-hidden="true" />
                  <span>
                    Or drag and drop <code>.md</code> / <code>.markdown</code>{" "}
                    files anywhere in this window
                  </span>
                </div>
              </div>

              {recentFiles.length > 0 && (
                <div className="welcome-recent">
                  <div className="welcome-recent-header">
                    <span className="welcome-recent-title">
                      <Clock size={14} aria-hidden="true" />
                      Recent Files
                    </span>
                    <button
                      type="button"
                      className="text-action-btn"
                      onClick={clearRecent}
                    >
                      Clear
                    </button>
                  </div>
                  <ul className="welcome-recent-list">
                    {recentFiles.map((file) => (
                      <li key={file.path} className="welcome-recent-item">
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
                          aria-label={`Remove ${file.name} from recent files`}
                          title="Remove from recent files"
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
            <p>Drop Markdown files to open</p>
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
              Unsaved changes
            </h2>
            <p className="modal-body">
              <strong>{pendingCloseTab.name}</strong> has unsaved changes. Do
              you want to save before closing?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingCloseTabId(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  closeTabById(pendingCloseTab.id, true);
                  setPendingCloseTabId(null);
                }}
              >
                Discard &amp; Close
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  void handleSaveTab(pendingCloseTab).then((saved) => {
                    if (saved) {
                      closeTabById(pendingCloseTab.id, true);
                      setPendingCloseTabId(null);
                    }
                  });
                }}
              >
                Save &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
