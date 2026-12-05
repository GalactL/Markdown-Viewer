// @vitest-environment jsdom
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, createElement } from "react";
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

import { ContextMenu } from "./components/ContextMenu.tsx";
import {
  OutlineSidebar,
  OUTLINE_WIDTH_STORAGE_KEY,
  DEFAULT_OUTLINE_WIDTH,
  MIN_OUTLINE_WIDTH,
  MAX_OUTLINE_WIDTH,
  loadOutlineWidth,
  saveOutlineWidth,
} from "./components/OutlineSidebar.tsx";
import { TabBar } from "./components/TabBar.tsx";
import {
  App,
  buildRecentFileContextMenuItems,
  buildTabContextMenuItems,
  type AppProps,
} from "./App.tsx";
import type { TabItem } from "./state/tabs.ts";

function setTauriRuntime(enabled: boolean): void {
  const win = window as unknown as Record<string, unknown>;
  if (enabled) {
    win.__TAURI_INTERNALS__ = {};
  } else {
    delete win.__TAURI_INTERNALS__;
  }
}

beforeEach(() => {
  mockInvoke.mockReset();
  mockSaveDialog.mockReset();
  mockOpenDialog.mockReset();
  window.localStorage.clear();
  setTauriRuntime(false);
});

let activeRoot: Root | null = null;
let activeContainer: HTMLElement | null = null;

function mount(element: React.ReactElement): HTMLElement {
  activeContainer = document.createElement("div");
  document.body.appendChild(activeContainer);
  activeRoot = createRoot(activeContainer);
  act(() => {
    activeRoot!.render(element);
  });
  return activeContainer;
}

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
});

describe("ContextMenu", () => {
  it("renders menu items, respects disabled state, and invokes enabled callbacks", () => {
    const onReveal = vi.fn();
    const onCopy = vi.fn();
    const onClose = vi.fn();

    const container = mount(
      <ContextMenu
        x={100}
        y={120}
        onClose={onClose}
        items={[
          {
            id: "reveal",
            label: "Open containing folder",
            disabled: true,
            onSelect: onReveal,
          },
          {
            id: "copy",
            label: "Copy path",
            onSelect: onCopy,
          },
        ]}
      />,
    );

    const menu = container.querySelector('[role="menu"]');
    expect(menu).toBeTruthy();

    const items = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    );
    expect(items).toHaveLength(2);
    const [revealItem, copyItem] = items;

    expect(revealItem.disabled).toBe(true);
    expect(copyItem.disabled).toBe(false);

    act(() => {
      revealItem.click();
    });
    expect(onReveal).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      copyItem.click();
    });
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("dismisses on Escape key and outside mousedown", () => {
    const onClose = vi.fn();

    const container = mount(
      <div>
        <div data-testid="outside">Outside</div>
        <ContextMenu
          x={50}
          y={50}
          onClose={onClose}
          items={[{ id: "close", label: "Close", onSelect: vi.fn() }]}
        />
      </div>,
    );

    act(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    const outside = container.querySelector('[data-testid="outside"]')!;
    act(() => {
      outside.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("TabBar context menu", () => {
  it("triggers onTabContextMenu with tab and coordinates on right-click", () => {
    const onTabContextMenu = vi.fn();
    const tab: TabItem = {
      id: "tab-1",
      path: "C:/docs/readme.md",
      name: "readme.md",
      content: "# Readme",
      savedContent: "# Readme",
      isDirty: false,
      scrollTop: 0,
      mode: "reader",
      dir: "C:/docs",
    };

    const container = mount(
      <TabBar
        tabs={[tab]}
        activeTabId="tab-1"
        onSelectTab={vi.fn()}
        onCloseTab={vi.fn()}
        onTabContextMenu={onTabContextMenu}
      />,
    );

    const tabEl = container.querySelector('[role="tab"]')!;
    act(() => {
      tabEl.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: 240,
          clientY: 85,
        }),
      );
    });

    expect(onTabContextMenu).toHaveBeenCalledTimes(1);
    expect(onTabContextMenu).toHaveBeenCalledWith(tab, { x: 240, y: 85 });
  });
});

describe("Context menu item builders", () => {
  it("enables reveal, copy, close, and close-all for a saved tab and invokes actions (EN & FR)", () => {
    const revealInFolder = vi.fn();
    const copyPath = vi.fn();
    const onCloseTab = vi.fn();
    const onCloseAllTabs = vi.fn();
    const onCloseMenu = vi.fn();

    const items = buildTabContextMenuItems(
      { id: "tab-saved", path: "C:/docs/notes.md" },
      {
        isTauri: true,
        revealInFolder,
        copyPath,
        onCloseTab,
        onCloseAllTabs,
      },
      "en",
    );

    const container = mount(
      <ContextMenu x={10} y={20} onClose={onCloseMenu} items={items} />,
    );

    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    );
    expect(buttons.map((btn) => btn.textContent)).toEqual([
      "Open containing folder",
      "Copy path",
      "Close",
      "Close all tabs",
    ]);
    expect(buttons.every((btn) => !btn.disabled)).toBe(true);

    act(() => {
      buttons[0].click();
      buttons[1].click();
      buttons[2].click();
      buttons[3].click();
    });

    expect(revealInFolder).toHaveBeenCalledWith("C:/docs/notes.md");
    expect(copyPath).toHaveBeenCalledWith("C:/docs/notes.md");
    expect(onCloseTab).toHaveBeenCalledWith("tab-saved");
    expect(onCloseAllTabs).toHaveBeenCalledTimes(1);

    const frItems = buildTabContextMenuItems(
      { id: "tab-saved", path: "C:/docs/notes.md" },
      {
        isTauri: true,
        revealInFolder,
        copyPath,
        onCloseTab,
        onCloseAllTabs,
      },
      "fr",
    );
    expect(frItems.map((item) => item.label)).toEqual([
      "Ouvrir le dossier contenant",
      "Copier le chemin",
      "Fermer",
      "Fermer tous les onglets",
    ]);
  });

  it("disables reveal and copy for an unsaved tab while keeping Close and Close all tabs enabled", () => {
    const revealInFolder = vi.fn();
    const copyPath = vi.fn();
    const onCloseTab = vi.fn();
    const onCloseAllTabs = vi.fn();

    const items = buildTabContextMenuItems(
      { id: "tab-unsaved", path: null },
      {
        isTauri: true,
        revealInFolder,
        copyPath,
        onCloseTab,
        onCloseAllTabs,
      },
    );

    const container = mount(
      <ContextMenu x={10} y={20} onClose={vi.fn()} items={items} />,
    );

    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    );
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);
    expect(buttons[2].disabled).toBe(false);
    expect(buttons[3].disabled).toBe(false);

    act(() => {
      buttons[0].click();
      buttons[1].click();
      buttons[2].click();
      buttons[3].click();
    });

    expect(revealInFolder).not.toHaveBeenCalled();
    expect(copyPath).not.toHaveBeenCalled();
    expect(onCloseTab).toHaveBeenCalledWith("tab-unsaved");
    expect(onCloseAllTabs).toHaveBeenCalledTimes(1);
  });

  it("builds recent-file context menu items and invokes reveal and copy", () => {
    const revealInFolder = vi.fn();
    const copyPath = vi.fn();

    const items = buildRecentFileContextMenuItems("C:/docs/recent.md", {
      isTauri: true,
      revealInFolder,
      copyPath,
    });

    const container = mount(
      <ContextMenu x={30} y={40} onClose={vi.fn()} items={items} />,
    );

    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    );
    expect(buttons.map((btn) => btn.textContent)).toEqual([
      "Open containing folder",
      "Copy path",
    ]);
    expect(buttons.every((btn) => !btn.disabled)).toBe(true);

    act(() => {
      buttons[0].click();
      buttons[1].click();
    });

    expect(revealInFolder).toHaveBeenCalledWith("C:/docs/recent.md");
    expect(copyPath).toHaveBeenCalledWith("C:/docs/recent.md");
  });
});

describe("Close all tabs workflow in App", () => {
  async function setupAppWithTabs() {
    setTauriRuntime(true);
    const fileMap: Record<
      string,
      { path: string; name: string; content: string; dir: string }
    > = {
      "C:/docs/a.md": {
        path: "C:/docs/a.md",
        name: "a.md",
        content: "# A",
        dir: "C:/docs",
      },
      "C:/docs/b.md": {
        path: "C:/docs/b.md",
        name: "b.md",
        content: "# B",
        dir: "C:/docs",
      },
    };
    const writtenFiles: Array<{ path: string; content: string }> = [];

    mockInvoke.mockImplementation(
      async (cmd: string, args?: Record<string, unknown>) => {
        if (cmd === "get_initial_files") {
          return ["C:/docs/a.md", "C:/docs/b.md"];
        }
        if (cmd === "read_markdown_file") {
          return fileMap[String(args?.path ?? "")];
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

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40));
    });

    return { container, writtenFiles };
  }

  function triggerCloseAllFromTabContextMenu(container: HTMLElement) {
    const firstTab = container.querySelector('[role="tab"]')!;
    act(() => {
      firstTab.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: 100,
          clientY: 40,
        }),
      );
    });
    const closeAllBtn = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
    ).find((btn) => btn.textContent === "Close all tabs")!;
    act(() => {
      closeAllBtn.click();
    });
  }

  function makeFirstTabDirty(container: HTMLElement) {
    const firstTab = Array.from(
      container.querySelectorAll<HTMLElement>('[role="tab"]'),
    ).find((el) => el.textContent?.includes("a.md"))!;
    act(() => {
      firstTab.click();
    });
    const splitBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Split edit mode"]',
    )!;
    act(() => {
      splitBtn.click();
    });
    const ta = container.querySelector<HTMLTextAreaElement>(
      '[data-testid="editor-a.md"]',
    )!;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value",
    )?.set;
    act(() => {
      setter?.call(ta, "# A modified");
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      ta.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  it("closes all clean tabs immediately without showing a confirmation modal", async () => {
    const { container } = await setupAppWithTabs();
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(2);

    triggerCloseAllFromTabContextMenu(container);

    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(0);
  });

  it("opens confirmation modal when any tab is dirty and supports Cancel, Discard, and Save All & Close", async () => {
    const { container, writtenFiles } = await setupAppWithTabs();
    makeFirstTabDirty(container);

    // 1. Cancel keeps all tabs open
    triggerCloseAllFromTabContextMenu(container);
    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(dialog?.textContent).toContain("1 tab has unsaved changes");

    const cancelBtn = Array.from(
      dialog!.querySelectorAll<HTMLButtonElement>("button"),
    ).find((b) => b.textContent === "Cancel")!;
    act(() => {
      cancelBtn.click();
    });
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(2);

    // 2. Save All & Close saves dirty tab(s) and closes all tabs
    triggerCloseAllFromTabContextMenu(container);
    const dialog2 = container.querySelector('[role="dialog"]')!;
    const saveAllBtn = Array.from(
      dialog2.querySelectorAll<HTMLButtonElement>("button"),
    ).find((b) => b.textContent === "Save All & Close")!;
    await act(async () => {
      saveAllBtn.click();
      await new Promise((resolve) => setTimeout(resolve, 30));
    });

    expect(writtenFiles).toEqual([
      { path: "C:/docs/a.md", content: "# A modified" },
    ]);
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(0);
  });

  it("discards all dirty tabs when Close All Without Saving is clicked", async () => {
    const { container, writtenFiles } = await setupAppWithTabs();
    makeFirstTabDirty(container);

    triggerCloseAllFromTabContextMenu(container);
    const dialog = container.querySelector('[role="dialog"]')!;
    const discardBtn = Array.from(
      dialog.querySelectorAll<HTMLButtonElement>("button"),
    ).find((b) => b.textContent === "Close All Without Saving")!;
    act(() => {
      discardBtn.click();
    });

    expect(writtenFiles).toEqual([]);
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(0);
  });
});

describe("OutlineSidebar resizing and localStorage persistence", () => {
  it("loads default width, clamps [160, 520], and persists width to localStorage", () => {
    expect(loadOutlineWidth()).toBe(DEFAULT_OUTLINE_WIDTH);

    saveOutlineWidth(100);
    expect(window.localStorage.getItem(OUTLINE_WIDTH_STORAGE_KEY)).toBe(
      String(MIN_OUTLINE_WIDTH),
    );
    expect(loadOutlineWidth()).toBe(MIN_OUTLINE_WIDTH);

    saveOutlineWidth(900);
    expect(window.localStorage.getItem(OUTLINE_WIDTH_STORAGE_KEY)).toBe(
      String(MAX_OUTLINE_WIDTH),
    );
    expect(loadOutlineWidth()).toBe(MAX_OUTLINE_WIDTH);
  });

  it("resizes OutlineSidebar on drag left/right and persists in App", async () => {
    const onWidthChange = vi.fn();
    const container = mount(
      <OutlineSidebar
        headings={[{ id: "h1", level: 1, text: "Intro" }]}
        isOpen={true}
        width={250}
        onWidthChange={onWidthChange}
        onSelectHeading={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const aside = container.querySelector<HTMLElement>("aside.outline-sidebar")!;
    expect(aside.style.width).toBe("250px");

    const separator = container.querySelector<HTMLElement>(
      '[role="separator"].outline-resize-handle',
    )!;
    expect(separator).toBeTruthy();
    expect(separator.getAttribute("aria-orientation")).toBe("vertical");

    // Drag right by +80px -> 330px
    act(() => {
      separator.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, clientX: 250 }),
      );
      window.dispatchEvent(new MouseEvent("mousemove", { clientX: 330 }));
      window.dispatchEvent(new MouseEvent("mouseup", { clientX: 330 }));
    });
    expect(onWidthChange).toHaveBeenLastCalledWith(330);

    // Drag left past min -> clamped to 160px
    act(() => {
      separator.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, clientX: 250 }),
      );
      window.dispatchEvent(new MouseEvent("mousemove", { clientX: 100 }));
      window.dispatchEvent(new MouseEvent("mouseup", { clientX: 100 }));
    });
    expect(onWidthChange).toHaveBeenLastCalledWith(MIN_OUTLINE_WIDTH);

    // Verify App initializes from and persists to localStorage
    window.localStorage.setItem(OUTLINE_WIDTH_STORAGE_KEY, "340");
    setTauriRuntime(true);
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_initial_files") return ["C:/docs/a.md"];
      if (cmd === "read_markdown_file") {
        return {
          path: "C:/docs/a.md",
          name: "a.md",
          content: "# Heading",
          dir: "C:/docs",
        };
      }
      return undefined;
    });

    // Unmount standalone OutlineSidebar and mount App
    act(() => {
      activeRoot!.unmount();
      activeRoot = null;
    });
    activeContainer!.remove();
    activeContainer = null;

    const appContainer = mount(createElement(App));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40));
    });

    const appAside = appContainer.querySelector<HTMLElement>(
      "aside.outline-sidebar",
    )!;
    expect(appAside.style.width).toBe("340px");

    const appSep = appContainer.querySelector<HTMLElement>(
      '[role="separator"].outline-resize-handle',
    )!;
    act(() => {
      appSep.dispatchEvent(
        new MouseEvent("mousedown", { bubbles: true, clientX: 340 }),
      );
      window.dispatchEvent(new MouseEvent("mousemove", { clientX: 410 }));
      window.dispatchEvent(new MouseEvent("mouseup", { clientX: 410 }));
    });

    expect(appAside.style.width).toBe("410px");
    expect(window.localStorage.getItem(OUTLINE_WIDTH_STORAGE_KEY)).toBe("410");
  });
});
