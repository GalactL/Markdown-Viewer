// @vitest-environment jsdom
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, useState, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";

const mockInvoke = vi.fn();
const mockSaveDialog = vi.fn();
const mockOpenDialog = vi.fn();

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
  convertFileSrc: (path: string) => path,
}));

vi.mock("@tauri-apps/api/event", () => ({
  listen: async () => () => {},
}));

vi.mock("@tauri-apps/api/webview", () => ({
  getCurrentWebview: () => ({
    onDragDropEvent: async () => () => {},
  }),
}));

vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({
    show: async () => undefined,
    destroy: async () => undefined,
    onCloseRequested: async () => () => {},
  }),
}));

vi.mock("@tauri-apps/plugin-dialog", () => ({
  open: (...args: unknown[]) => mockOpenDialog(...args),
  save: (...args: unknown[]) => mockSaveDialog(...args),
}));

import {
  getTranslations,
  resolveLanguage,
  type ResolvedLanguage,
} from "./i18n/translations.ts";
import { DEFAULT_SETTINGS, type AppSettings } from "./state/settings.ts";
import type { TabItem } from "./state/tabs.ts";
import {
  App,
  buildRecentFileContextMenuItems,
  buildTabContextMenuItems,
  saveAllDirtyTabs,
  type AppProps,
} from "./App.tsx";
import { ConflictBanner } from "./components/ConflictBanner.tsx";
import { OutlineSidebar } from "./components/OutlineSidebar.tsx";
import { SearchBar } from "./components/SearchBar.tsx";
import { SettingsModal } from "./components/SettingsModal.tsx";
import { StatusBar } from "./components/StatusBar.tsx";
import { TabBar } from "./components/TabBar.tsx";
import { Toolbar } from "./components/Toolbar.tsx";
import { UpdatePrompt } from "./components/UpdatePrompt.tsx";

let activeRoot: Root | null = null;
let activeContainer: HTMLElement | null = null;

function mount(element: ReactElement): HTMLElement {
  activeContainer = document.createElement("div");
  document.body.appendChild(activeContainer);
  activeRoot = createRoot(activeContainer);
  act(() => {
    activeRoot!.render(element);
  });
  return activeContainer;
}

function setTauriRuntime(enabled: boolean): void {
  const win = window as unknown as Record<string, unknown>;
  if (enabled) {
    win.__TAURI_INTERNALS__ = {};
  } else {
    delete win.__TAURI_INTERNALS__;
  }
}

function makeTab(
  overrides: Partial<TabItem> & { id: string; name: string },
): TabItem {
  return {
    path: null,
    content: "# Hello",
    savedContent: "# Hello",
    isDirty: false,
    mode: "reader",
    scrollTop: 0,
    ...overrides,
  };
}

beforeEach(() => {
  mockInvoke.mockReset();
  mockSaveDialog.mockReset();
  mockOpenDialog.mockReset();
  window.localStorage.clear();
  setTauriRuntime(false);
});

afterEach(() => {
  if (activeRoot) {
    act(() => {
      activeRoot!.unmount();
    });
    activeRoot = null;
  }
  if (activeContainer) {
    activeContainer.remove();
    activeContainer = null;
  }
  window.localStorage.clear();
  setTauriRuntime(false);
  vi.restoreAllMocks();
});

describe("resolveLanguage & translation dictionaries", () => {
  it("resolves system language from navigator.language (fr* -> fr, otherwise en)", () => {
    expect(resolveLanguage("system", "fr-FR")).toBe("fr");
    expect(resolveLanguage("system", "fr-CA")).toBe("fr");
    expect(resolveLanguage("system", "FR")).toBe("fr");
    expect(resolveLanguage("system", "en-US")).toBe("en");
    expect(resolveLanguage("system", "de-DE")).toBe("en");
    expect(resolveLanguage("system", "")).toBe("en");

    const navSpy = vi
      .spyOn(window.navigator, "language", "get")
      .mockReturnValue("fr-FR");
    expect(resolveLanguage("system")).toBe("fr");

    navSpy.mockReturnValue("en-GB");
    expect(resolveLanguage("system")).toBe("en");
  });

  it("respects explicit en and fr settings regardless of navigator.language", () => {
    vi.spyOn(window.navigator, "language", "get").mockReturnValue("fr-FR");
    expect(resolveLanguage("en")).toBe("en");
    expect(resolveLanguage("en", "fr-FR")).toBe("en");

    vi.spyOn(window.navigator, "language", "get").mockReturnValue("en-US");
    expect(resolveLanguage("fr")).toBe("fr");
    expect(resolveLanguage("fr", "en-US")).toBe("fr");
  });

  it("provides distinct French and English translations", () => {
    const enT = getTranslations("en");
    const frT = getTranslations("fr");

    expect(enT.toolbar.open).toBe("Open");
    expect(frT.toolbar.open).toBe("Ouvrir");
    expect(enT.toolbar.save).toBe("Save");
    expect(frT.toolbar.save).toBe("Enregistrer");
    expect(enT.settings.tabs.appearance).toBe("Appearance");
    expect(frT.settings.tabs.appearance).toBe("Apparence");
    expect(enT.statusBar.stats(1, 2)).toBe("1 word · 2 lines");
    expect(frT.statusBar.stats(1, 2)).toBe("1 mot · 2 lignes");
    expect(enT.status.savedMultiple(3)).toBe("Saved 3 files");
    expect(frT.status.savedMultiple(3)).toBe("3 fichiers enregistrés");
  });
});

describe("UI components FR/EN localization", () => {
  it("renders Toolbar, StatusBar, TabBar, SearchBar, OutlineSidebar, ConflictBanner, and UpdatePrompt in French", () => {
    const lang: ResolvedLanguage = "fr";
    const tab = makeTab({
      id: "tab-1",
      path: "/docs/guide.md",
      name: "guide.md",
      isDirty: true,
    });

    const container = mount(
      createElement(
        "div",
        null,
        createElement(Toolbar, {
          hasActiveTab: true,
          isDirty: true,
          mode: "reader",
          isOutlineOpen: true,
          isSearchOpen: true,
          resolvedTheme: "light",
          zoom: 100,
          language: lang,
          onChangeZoom: vi.fn(),
          onOpenFile: vi.fn(),
          onSaveFile: vi.fn(),
          onToggleOutline: vi.fn(),
          onToggleSearch: vi.fn(),
          onOpenSettings: vi.fn(),
        }),
        createElement(TabBar, {
          tabs: [tab],
          activeTabId: "tab-1",
          language: lang,
          onSelectTab: vi.fn(),
          onCloseTab: vi.fn(),
        }),
        createElement(OutlineSidebar, {
          headings: [],
          isOpen: true,
          language: lang,
          onSelectHeading: vi.fn(),
          onClose: vi.fn(),
        }),
        createElement(ConflictBanner, {
          fileName: "guide.md",
          language: lang,
          onReload: vi.fn(),
          onDismiss: vi.fn(),
        }),
        createElement(SearchBar, {
          isOpen: true,
          query: "missing",
          matchCount: 0,
          activeMatchIndex: 0,
          language: lang,
          onQueryChange: vi.fn(),
          onNext: vi.fn(),
          onPrev: vi.fn(),
          onClose: vi.fn(),
        }),
        createElement(UpdatePrompt, {
          version: "0.4.0",
          isSelfUpdatable: true,
          language: lang,
          onUpdateAndRestart: vi.fn(),
          onDownloadUpdate: vi.fn(),
          onLater: vi.fn(),
          onSkipVersion: vi.fn(),
        }),
        createElement(StatusBar, {
          hasActiveTab: true,
          content: "# Titre\n\nBonjour le monde",
          zoom: 100,
          language: lang,
          onChangeZoom: vi.fn(),
        }),
      ),
    );

    expect(container.textContent).toContain("Ouvrir");
    expect(container.textContent).toContain("Enregistrer");
    expect(container.textContent).toContain("Lecture");
    expect(container.textContent).toContain("Riche");
    expect(container.textContent).toContain("Divisé");
    expect(container.textContent).toContain("Aucun titre dans ce document");
    expect(container.textContent).toContain("Recharger depuis le disque");
    expect(container.textContent).toContain("Conserver mes modifications");
    expect(container.textContent).toContain("0 résultat");
    expect(container.textContent).toContain("Mettre à jour et redémarrer");
    expect(container.textContent).toContain("5 mots · 3 lignes");
    expect(
      container.querySelector('button[aria-label="Fermer guide.md"]'),
    ).toBeTruthy();

    const tabMenu = buildTabContextMenuItems(
      tab,
      {
        isTauri: true,
        revealInFolder: vi.fn(),
        copyPath: vi.fn(),
        onCloseTab: vi.fn(),
        onCloseAllTabs: vi.fn(),
      },
      "fr",
    );
    expect(tabMenu.map((item) => item.label)).toEqual([
      "Ouvrir le dossier contenant",
      "Copier le chemin",
      "Fermer",
      "Fermer tous les onglets",
    ]);

    const recentMenu = buildRecentFileContextMenuItems(
      "/docs/guide.md",
      {
        isTauri: true,
        revealInFolder: vi.fn(),
        copyPath: vi.fn(),
      },
      "fr",
    );
    expect(recentMenu.map((item) => item.label)).toEqual([
      "Ouvrir le dossier contenant",
      "Copier le chemin",
    ]);
  });

  it("allows switching language in SettingsModal between English and Français", () => {
    function ControlledModal() {
      const [settings, setSettings] = useState<AppSettings>({
        ...DEFAULT_SETTINGS,
        language: "en",
      });
      return createElement(SettingsModal, {
        isOpen: true,
        settings,
        language: resolveLanguage(settings.language),
        onChange: setSettings,
        onClose: vi.fn(),
      });
    }

    const container = mount(createElement(ControlledModal));
    const findBtn = (label: string) =>
      Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(
        (btn) => btn.textContent?.trim() === label,
      );

    expect(container.querySelector(".settings-title")?.textContent).toBe(
      "Settings",
    );

    // Navigate to Behavior tab and select Français
    act(() => {
      findBtn("Behavior")!.click();
    });
    expect(container.textContent).toContain("Language");
    act(() => {
      findBtn("Français")!.click();
    });

    expect(container.querySelector(".settings-title")?.textContent).toBe(
      "Paramètres",
    );
    const tabs = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ).map((el) => el.textContent);
    expect(tabs).toEqual(["Apparence", "Comportement", "Éditeur"]);
    expect(findBtn("Terminé")).toBeTruthy();
    expect(findBtn("Réinitialiser")).toBeTruthy();

    // Switch back to English
    act(() => {
      findBtn("English")!.click();
    });
    expect(container.querySelector(".settings-title")?.textContent).toBe(
      "Settings",
    );
    expect(findBtn("Done")).toBeTruthy();
  });
});

describe("Ctrl+S save all dirty tabs", () => {
  it("saves all dirty tabs with disk paths and prompts Save As only for active untitled dirty tab", async () => {
    const dirtyDisk1 = makeTab({
      id: "t1",
      path: "/docs/a.md",
      name: "a.md",
      content: "edited a",
      savedContent: "orig a",
      isDirty: true,
    });
    const cleanDisk = makeTab({
      id: "t2",
      path: "/docs/clean.md",
      name: "clean.md",
      content: "clean",
      savedContent: "clean",
      isDirty: false,
    });
    const dirtyDisk2 = makeTab({
      id: "t3",
      path: "/docs/b.md",
      name: "b.md",
      content: "edited b",
      savedContent: "orig b",
      isDirty: true,
    });
    const activeUntitled = makeTab({
      id: "t4",
      path: null,
      name: "untitled-active.md",
      content: "draft 1",
      savedContent: "",
      isDirty: true,
    });
    const inactiveUntitled = makeTab({
      id: "t5",
      path: null,
      name: "untitled-inactive.md",
      content: "draft 2",
      savedContent: "",
      isDirty: true,
    });

    const savedIds: string[] = [];
    const saveTab = vi.fn(async (tab: TabItem) => {
      savedIds.push(tab.id);
      return true;
    });

    const result = await saveAllDirtyTabs({
      tabs: [
        dirtyDisk1,
        cleanDisk,
        dirtyDisk2,
        activeUntitled,
        inactiveUntitled,
      ],
      activeTabId: "t4",
      saveTab,
    });

    expect(savedIds).toEqual(["t1", "t3", "t4"]);
    expect(result.attemptedCount).toBe(3);
    expect(result.failedCount).toBe(0);
    expect(result.savedTabs.map((t) => t.id)).toEqual(["t1", "t3", "t4"]);
  });

  it("enables Toolbar Save button when any tab is dirty and saves all dirty disk-backed tabs on Ctrl+S in App", async () => {
    setTauriRuntime(true);

    const fileMap: Record<
      string,
      { path: string; name: string; content: string; dir: string }
    > = {
      "C:/docs/a.md": {
        path: "C:/docs/a.md",
        name: "a.md",
        content: "Initial A",
        dir: "C:/docs",
      },
      "C:/docs/b.md": {
        path: "C:/docs/b.md",
        name: "b.md",
        content: "Initial B",
        dir: "C:/docs",
      },
      "C:/docs/c.md": {
        path: "C:/docs/c.md",
        name: "c.md",
        content: "Initial C",
        dir: "C:/docs",
      },
    };

    const writtenFiles: Array<{ path: string; content: string }> = [];

    mockInvoke.mockImplementation(
      async (cmd: string, args?: Record<string, unknown>) => {
        if (cmd === "get_initial_files") {
          return ["C:/docs/a.md", "C:/docs/b.md", "C:/docs/c.md"];
        }
        if (cmd === "read_markdown_file") {
          const p = String(args?.path ?? "");
          return fileMap[p];
        }
        if (cmd === "write_markdown_file") {
          writtenFiles.push({
            path: String(args?.path ?? ""),
            content: String(args?.content ?? ""),
          });
          return undefined;
        }
        return undefined;
      },
    );

    const container = mount(
      createElement<AppProps>(App, {
        renderSplitEditor: ({ tab, onChange }) =>
          createElement("textarea", {
            "data-testid": `editor-${tab.name}`,
            value: tab.content,
            onChange: (e: { target: { value: string } }) =>
              onChange(e.target.value),
          }),
      }),
    );

    // Wait for initial files to load
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40));
    });

    const getTabByName = (name: string) =>
      Array.from(container.querySelectorAll<HTMLElement>('[role="tab"]')).find(
        (el) => el.textContent?.includes(name),
      )!;

    const switchToSplit = () => {
      const splitBtn = container.querySelector<HTMLButtonElement>(
        'button[aria-label="Split edit mode"]',
      )!;
      act(() => {
        splitBtn.click();
      });
    };

    const editTextarea = (name: string, nextValue: string) => {
      const ta = container.querySelector<HTMLTextAreaElement>(
        `[data-testid="editor-${name}"]`,
      )!;
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        "value",
      )?.set;
      act(() => {
        setter?.call(ta, nextValue);
        ta.dispatchEvent(new Event("input", { bubbles: true }));
        ta.dispatchEvent(new Event("change", { bubbles: true }));
      });
    };

    // Edit a.md
    act(() => {
      getTabByName("a.md").click();
    });
    switchToSplit();
    editTextarea("a.md", "Updated A");

    // Edit b.md
    act(() => {
      getTabByName("b.md").click();
    });
    switchToSplit();
    editTextarea("b.md", "Updated B");

    // Switch to clean tab c.md
    act(() => {
      getTabByName("c.md").click();
    });

    // Save button must STILL be enabled even though active tab c.md is clean
    const saveBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Save file (Ctrl+S)"]',
    )!;
    expect(saveBtn.disabled).toBe(false);

    // Press Ctrl+S globally
    await act(async () => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "s",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 30));
    });

    expect(writtenFiles).toEqual([
      { path: "C:/docs/a.md", content: "Updated A" },
      { path: "C:/docs/b.md", content: "Updated B" },
    ]);
    expect(saveBtn.disabled).toBe(true);
    expect(container.querySelector(".app-status-banner")?.textContent).toBe(
      "Saved 2 files",
    );
  });
});
