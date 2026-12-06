// @vitest-environment jsdom
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";

const mockInvoke = vi.fn();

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
  open: async () => null,
  save: async () => null,
}));

import { App, scheduleTauriWindowShow } from "./App.tsx";
import { SETTINGS_STORAGE_KEY } from "./state/settings.ts";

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

describe("App startup and tab restoration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    setTauriRuntime(true);
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
  });

  afterEach(() => {
    act(() => {
      if (activeRoot) {
        activeRoot.unmount();
      }
    });
    if (activeContainer && activeContainer.parentNode) {
      activeContainer.parentNode.removeChild(activeContainer);
    }
    activeRoot = null;
    activeContainer = null;
    vi.restoreAllMocks();
  });

  it("c.md opened at startup with restoreTabs: true (a.md, b.md) -> all 3 tabs open, c.md is active", async () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ restoreTabs: true }),
    );
    localStorage.setItem(
      "md-viewer:open-tabs",
      JSON.stringify(["/path/to/a.md", "/path/to/b.md"]),
    );

    mockInvoke.mockImplementation(async (cmd: string, args?: { path?: string }) => {
      if (cmd === "get_initial_files") {
        return ["/path/to/c.md"];
      }
      if (cmd === "read_markdown_file") {
        return {
          path: args?.path || "",
          name: args?.path?.split("/").pop() || "file.md",
          content: "# Content",
          dir: "/path/to",
        };
      }
      return null;
    });

    mount(createElement(App));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const tabs = activeContainer?.querySelectorAll("[role='tab']") ?? [];
    expect(tabs.length).toBe(3);

    const tabNames = Array.from(tabs).map((t) => t.querySelector(".tab-name")?.textContent?.trim());
    expect(tabNames).toEqual(["a.md", "b.md", "c.md"]);

    const activeTab = activeContainer?.querySelector("[role='tab'][aria-selected='true']");
    expect(activeTab?.querySelector(".tab-name")?.textContent?.trim()).toBe("c.md");
  });

  it("a.md opened at startup when [a.md, b.md] are restored -> no duplicate a.md, a.md is active", async () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ restoreTabs: true }),
    );
    localStorage.setItem(
      "md-viewer:open-tabs",
      JSON.stringify(["/path/to/a.md", "/path/to/b.md"]),
    );

    mockInvoke.mockImplementation(async (cmd: string, args?: { path?: string }) => {
      if (cmd === "get_initial_files") {
        return ["/path/to/a.md"];
      }
      if (cmd === "read_markdown_file") {
        return {
          path: args?.path || "",
          name: args?.path?.split("/").pop() || "file.md",
          content: "# Content",
          dir: "/path/to",
        };
      }
      return null;
    });

    mount(createElement(App));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const tabs = activeContainer?.querySelectorAll("[role='tab']") ?? [];
    expect(tabs.length).toBe(2);

    const tabNames = Array.from(tabs).map((t) => t.querySelector(".tab-name")?.textContent?.trim());
    expect(tabNames).toEqual(["a.md", "b.md"]);

    const activeTab = activeContainer?.querySelector("[role='tab'][aria-selected='true']");
    expect(activeTab?.querySelector(".tab-name")?.textContent?.trim()).toBe("a.md");
  });

  it("no CLI files with restoreTabs: true -> restored tabs open normally", async () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ restoreTabs: true }),
    );
    localStorage.setItem(
      "md-viewer:open-tabs",
      JSON.stringify(["/path/to/a.md", "/path/to/b.md"]),
    );

    mockInvoke.mockImplementation(async (cmd: string, args?: { path?: string }) => {
      if (cmd === "get_initial_files") {
        return [];
      }
      if (cmd === "read_markdown_file") {
        return {
          path: args?.path || "",
          name: args?.path?.split("/").pop() || "file.md",
          content: "# Content",
          dir: "/path/to",
        };
      }
      return null;
    });

    mount(createElement(App));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const tabs = activeContainer?.querySelectorAll("[role='tab']") ?? [];
    expect(tabs.length).toBe(2);

    const tabNames = Array.from(tabs).map((t) => t.querySelector(".tab-name")?.textContent?.trim());
    expect(tabNames).toEqual(["a.md", "b.md"]);
  });
});

describe("scheduleTauriWindowShow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows the window on the first animation frame and only once", () => {
    let rafCallback: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallback = cb;
      return 42;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const showWindow = vi.fn().mockResolvedValue(undefined);
    const cleanup = scheduleTauriWindowShow(showWindow);

    expect(showWindow).not.toHaveBeenCalled();

    rafCallback?.(16);
    expect(showWindow).toHaveBeenCalledTimes(1);

    // Advancing past the 600ms fallback must not call showWindow a second time
    vi.advanceTimersByTime(600);
    expect(showWindow).toHaveBeenCalledTimes(1);

    cleanup();
  });

  it("falls back to showing the window after 600ms if rAF never fires", () => {
    vi.stubGlobal("requestAnimationFrame", () => 7);
    const cancelRaf = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancelRaf);

    const showWindow = vi.fn().mockResolvedValue(undefined);
    scheduleTauriWindowShow(showWindow);

    vi.advanceTimersByTime(599);
    expect(showWindow).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(showWindow).toHaveBeenCalledTimes(1);
    expect(cancelRaf).toHaveBeenCalledWith(7);
  });

  it("cancels pending rAF and fallback timer on cleanup", () => {
    vi.stubGlobal("requestAnimationFrame", () => 99);
    const cancelRaf = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancelRaf);

    const showWindow = vi.fn().mockResolvedValue(undefined);
    const cleanup = scheduleTauriWindowShow(showWindow);

    cleanup();
    expect(cancelRaf).toHaveBeenCalledWith(99);

    vi.advanceTimersByTime(1000);
    expect(showWindow).not.toHaveBeenCalled();
  });

  it("swallows rejections from showWindow", async () => {
    let rafCallback: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallback = cb;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const showWindow = vi.fn().mockRejectedValue(new Error("show failed"));
    scheduleTauriWindowShow(showWindow);

    rafCallback?.(16);
    expect(showWindow).toHaveBeenCalledTimes(1);
    await Promise.resolve();
  });
});

describe("Narrow-window Outline auto-collapse", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    setTauriRuntime(true);
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    mockInvoke.mockImplementation(async (cmd: string, args?: { path?: string }) => {
      if (cmd === "get_initial_files") {
        return ["/path/to/doc.md"];
      }
      if (cmd === "read_markdown_file") {
        return {
          path: args?.path || "",
          name: "doc.md",
          content: "# Heading 1\n\nBody text",
          dir: "/path/to",
        };
      }
      return null;
    });
  });

  afterEach(() => {
    act(() => {
      if (activeRoot) {
        activeRoot.unmount();
      }
    });
    if (activeContainer && activeContainer.parentNode) {
      activeContainer.parentNode.removeChild(activeContainer);
    }
    activeRoot = null;
    activeContainer = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("auto-collapses OutlineSidebar when matchMedia transitions to (max-width: 768px) and allows manual reopen", async () => {
    let narrowMatches = false;
    const listeners = new Set<(event: MediaQueryListEvent) => void>();

    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(max-width: 768px)" ? narrowMatches : false,
      media: query,
      onchange: null,
      addEventListener: (_event: string, cb: (event: MediaQueryListEvent) => void) => {
        if (query === "(max-width: 768px)") {
          listeners.add(cb);
        }
      },
      removeEventListener: (_event: string, cb: (event: MediaQueryListEvent) => void) => {
        listeners.delete(cb);
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    }));

    mount(createElement(App));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    // Wide viewport initially -> OutlineSidebar is open
    expect(activeContainer?.querySelector(".outline-sidebar")).not.toBeNull();

    // Transition to narrow (<= 768px)
    narrowMatches = true;
    act(() => {
      for (const cb of listeners) {
        cb({ matches: true, media: "(max-width: 768px)" } as MediaQueryListEvent);
      }
    });

    expect(activeContainer?.querySelector(".outline-sidebar")).toBeNull();

    // User manually reopens Outline via the Toolbar button
    const outlineBtn = activeContainer?.querySelector<HTMLButtonElement>(
      'button[aria-label*="outline" i]',
    );
    expect(outlineBtn).not.toBeNull();

    act(() => {
      outlineBtn!.click();
    });

    expect(activeContainer?.querySelector(".outline-sidebar")).not.toBeNull();
  });

  it("starts with OutlineSidebar collapsed when initially mounted at <= 768px", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(max-width: 768px)",
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    }));

    mount(createElement(App));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(activeContainer?.querySelector(".outline-sidebar")).toBeNull();
  });

  it("applies get_installed_language on first launch when no saved settings exist", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_installed_language") {
        return "fr";
      }
      if (cmd === "get_initial_files") {
        return [];
      }
      return undefined;
    });

    mount(createElement(App));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockInvoke).toHaveBeenCalledWith("get_installed_language");
    expect(document.documentElement.lang).toBe("fr");
  });

  it("does not override existing saved settings with get_installed_language", async () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ language: "en" }),
    );
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_installed_language") {
        return "fr";
      }
      if (cmd === "get_initial_files") {
        return [];
      }
      return undefined;
    });

    mount(createElement(App));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockInvoke).not.toHaveBeenCalledWith("get_installed_language");
    expect(document.documentElement.lang).toBe("en");
  });

  it("applies European languages (e.g. de, pl) from get_installed_language on first launch", async () => {
    for (const lang of ["de", "pl"] as const) {
      localStorage.clear();
      mockInvoke.mockImplementation(async (cmd: string) => {
        if (cmd === "get_installed_language") {
          return lang;
        }
        if (cmd === "get_initial_files") {
          return [];
        }
        return undefined;
      });

      mount(createElement(App));

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockInvoke).toHaveBeenCalledWith("get_installed_language");
      expect(document.documentElement.lang).toBe(lang);

      act(() => {
        activeRoot?.unmount();
      });
      activeRoot = null;
      activeContainer?.remove();
      activeContainer = null;
    }
  });
});
