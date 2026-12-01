// @vitest-environment jsdom
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

import { describe, it, expect, vi, afterEach } from "vitest";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Toolbar } from "./components/Toolbar.tsx";
import { SettingsModal } from "./components/SettingsModal.tsx";
import { App } from "./App.tsx";
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  type AppSettings,
} from "./state/settings.ts";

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

function setRangeValue(input: HTMLInputElement, value: string): void {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )?.set;
  nativeSetter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function mockMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)" ? prefersDark : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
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
  document.documentElement.removeAttribute("data-theme");
});

describe("Toolbar 1-click theme toggle", () => {
  it("renders Sun/Moon based on resolvedTheme, never Monitor, and invokes toggle callback in 1 click", () => {
    const onToggleTheme = vi.fn();

    const container = mount(
      <Toolbar
        hasActiveTab={false}
        isDirty={false}
        mode="reader"
        isOutlineOpen={false}
        isSearchOpen={false}
        resolvedTheme="light"
        themePreference="system"
        zoom={100}
        onChangeZoom={vi.fn()}
        onOpenFile={vi.fn()}
        onSaveFile={vi.fn()}
        onToggleMode={vi.fn()}
        onToggleOutline={vi.fn()}
        onToggleSearch={vi.fn()}
        onToggleTheme={onToggleTheme}
        onOpenSettings={vi.fn()}
      />,
    );

    expect(container.querySelector("svg.lucide-monitor")).toBeNull();
    expect(container.querySelector("svg.lucide-moon")).toBeTruthy();

    const toggleBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Switch to Dark theme"]',
    );
    expect(toggleBtn).toBeTruthy();

    act(() => {
      toggleBtn!.click();
    });
    expect(onToggleTheme).toHaveBeenCalledTimes(1);

    act(() => {
      activeRoot!.render(
        <Toolbar
          hasActiveTab={false}
          isDirty={false}
          mode="reader"
          isOutlineOpen={false}
          isSearchOpen={false}
          resolvedTheme="dark"
          themePreference="system"
          zoom={100}
          onChangeZoom={vi.fn()}
          onOpenFile={vi.fn()}
          onSaveFile={vi.fn()}
          onToggleMode={vi.fn()}
          onToggleOutline={vi.fn()}
          onToggleSearch={vi.fn()}
          onToggleTheme={onToggleTheme}
          onOpenSettings={vi.fn()}
        />,
      );
    });

    expect(container.querySelector("svg.lucide-monitor")).toBeNull();
    expect(container.querySelector("svg.lucide-sun")).toBeTruthy();
    expect(
      container.querySelector('button[aria-label="Switch to Light theme"]'),
    ).toBeTruthy();
  });

  it("toggles directly between light and dark in App, including when starting from system theme", () => {
    mockMatchMedia(true); // OS prefers dark -> resolvedTheme starts as "dark"
    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_SETTINGS, theme: "system" }),
    );

    const container = mount(<App />);

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(container.querySelector("svg.lucide-monitor")).toBeNull();

    // 1st click from system(dark) -> light
    const toLightBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Switch to Light theme"]',
    );
    expect(toLightBtn).toBeTruthy();
    act(() => {
      toLightBtn!.click();
    });

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(
      JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY)!).theme,
    ).toBe("light");

    // 2nd click from light -> dark
    const toDarkBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Switch to Dark theme"]',
    );
    expect(toDarkBtn).toBeTruthy();
    act(() => {
      toDarkBtn!.click();
    });

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(
      JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY)!).theme,
    ).toBe("dark");
  });
});

function ControlledSettingsModal({
  initial = DEFAULT_SETTINGS,
  onClose = vi.fn(),
  onReset,
}: {
  initial?: AppSettings;
  onClose?: () => void;
  onReset?: () => void;
}) {
  const [settings, setSettings] = useState<AppSettings>(initial);
  return (
    <SettingsModal
      isOpen={true}
      settings={settings}
      onChange={setSettings}
      onClose={onClose}
      onReset={
        onReset
          ? () => {
              onReset();
              setSettings({ ...DEFAULT_SETTINGS });
            }
          : undefined
      }
    />
  );
}

describe("SettingsModal redesign", () => {
  it("navigates between Appearance, Behavior, and Editor tabs with ARIA tab semantics", () => {
    const container = mount(<ControlledSettingsModal />);

    const tablist = container.querySelector('[role="tablist"]');
    expect(tablist).toBeTruthy();

    const tabs = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    );
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Appearance",
      "Behavior",
      "Editor",
    ]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(tabs[1].getAttribute("aria-selected")).toBe("false");
    expect(tabs[2].getAttribute("aria-selected")).toBe("false");

    const panel = () => container.querySelector('[role="tabpanel"]')!;
    expect(panel().textContent).toContain("Theme");
    expect(panel().textContent).toContain("Font Family");
    expect(panel().textContent).not.toContain("Live Reload");

    // Switch to Behavior
    act(() => {
      tabs[1].click();
    });
    expect(tabs[0].getAttribute("aria-selected")).toBe("false");
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(panel().textContent).toContain("Default Mode");
    expect(panel().textContent).toContain("Live Reload");

    // Switch to Editor
    act(() => {
      tabs[2].click();
    });
    expect(tabs[2].getAttribute("aria-selected")).toBe("true");
    expect(panel().textContent).toContain("Line Numbers");
    expect(panel().textContent).toContain("Tab Size");
    expect(panel().textContent).toContain("Auto-save");
  });

  it("updates segmented controls, sliders, and toggle switches across all tabs", () => {
    const container = mount(<ControlledSettingsModal />);

    const getButtonByText = (text: string): HTMLButtonElement => {
      const btn = Array.from(
        container.querySelectorAll<HTMLButtonElement>("button"),
      ).find((el) => el.textContent?.trim() === text);
      if (!btn) {
        throw new Error(`Button "${text}" not found`);
      }
      return btn;
    };

    // Appearance: Theme segmented control (keeps System selectable)
    expect(getButtonByText("System").getAttribute("aria-pressed")).toBe("true");
    act(() => {
      getButtonByText("Dark").click();
    });
    expect(getButtonByText("Dark").getAttribute("aria-pressed")).toBe("true");
    expect(getButtonByText("System").getAttribute("aria-pressed")).toBe("false");

    // Appearance: Font Family & Max Width segmented controls
    act(() => {
      getButtonByText("Serif").click();
    });
    act(() => {
      getButtonByText("720px").click();
    });
    expect(getButtonByText("Serif").getAttribute("aria-pressed")).toBe("true");
    expect(getButtonByText("720px").getAttribute("aria-pressed")).toBe("true");

    // Appearance: Sliders (Font Size, Line Height, Zoom)
    const ranges = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[type="range"]'),
    );
    expect(ranges).toHaveLength(3);

    act(() => {
      setRangeValue(ranges[0], "20");
    });
    act(() => {
      setRangeValue(ranges[1], "1.8");
    });
    act(() => {
      setRangeValue(ranges[2], "125");
    });

    const rangeValues = Array.from(
      container.querySelectorAll(".settings-range-value"),
    ).map((el) => el.textContent);
    expect(rangeValues).toEqual(["20px", "1.80", "125%"]);

    // Behavior tab: Default Mode & Switches
    act(() => {
      getButtonByText("Behavior").click();
    });
    act(() => {
      getButtonByText("Split").click();
    });
    expect(getButtonByText("Split").getAttribute("aria-pressed")).toBe("true");

    const behaviorSwitches = Array.from(
      container.querySelectorAll<HTMLButtonElement>('button[role="switch"]'),
    );
    expect(behaviorSwitches).toHaveLength(4);
    expect(
      behaviorSwitches.map((sw) => sw.getAttribute("aria-checked")),
    ).toEqual(["true", "true", "true", "true"]);

    for (const sw of behaviorSwitches) {
      act(() => {
        sw.click();
      });
    }
    expect(
      behaviorSwitches.map((sw) => sw.getAttribute("aria-checked")),
    ).toEqual(["false", "false", "false", "false"]);

    // Editor tab: Switches & Tab Size segmented control
    act(() => {
      getButtonByText("Editor").click();
    });
    act(() => {
      getButtonByText("4").click();
    });
    expect(getButtonByText("4").getAttribute("aria-pressed")).toBe("true");

    const editorSwitches = Array.from(
      container.querySelectorAll<HTMLButtonElement>('button[role="switch"]'),
    );
    expect(editorSwitches).toHaveLength(3);
    expect(
      editorSwitches.map((sw) => sw.getAttribute("aria-checked")),
    ).toEqual(["true", "true", "false"]);

    for (const sw of editorSwitches) {
      act(() => {
        sw.click();
      });
    }
    expect(
      editorSwitches.map((sw) => sw.getAttribute("aria-checked")),
    ).toEqual(["false", "false", "true"]);
  });

  it("resets settings to defaults and supports Escape, backdrop click, and Close button", () => {
    const onClose = vi.fn();
    const onReset = vi.fn();

    const container = mount(
      <ControlledSettingsModal
        initial={{
          ...DEFAULT_SETTINGS,
          theme: "dark",
          fontSize: 22,
          autoSave: true,
        }}
        onClose={onClose}
        onReset={onReset}
      />,
    );

    const getButtonByText = (text: string): HTMLButtonElement =>
      Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(
        (el) => el.textContent?.trim() === text,
      )!;

    expect(getButtonByText("Dark").getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain("22px");

    // Reset to defaults
    act(() => {
      getButtonByText("Reset to defaults").click();
    });
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(getButtonByText("System").getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain(`${DEFAULT_SETTINGS.fontSize}px`);

    // Close button
    const closeBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Close settings"]',
    )!;
    act(() => {
      closeBtn.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Backdrop click
    const backdrop = container.querySelector<HTMLDivElement>(".modal-backdrop")!;
    act(() => {
      backdrop.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(2);

    // Escape key
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
