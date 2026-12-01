// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ContextMenu } from "./components/ContextMenu.tsx";
import { TabBar } from "./components/TabBar.tsx";
import type { TabItem } from "./state/tabs.ts";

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
