// @vitest-environment jsdom
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

import { afterEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TabBar } from "./components/TabBar.tsx";
import { createInitialTabsState, openFileTab, type TabItem } from "./state/tabs.ts";

let activeRoot: Root | null = null;
let activeContainer: HTMLElement | null = null;

function makeTab(id: string, name: string): TabItem {
  return {
    id,
    path: `/docs/${name}`,
    name,
    content: `# ${name}`,
    savedContent: `# ${name}`,
    isDirty: false,
    mode: "reader",
    scrollTop: 0,
  };
}

function renderTabBar(props: Parameters<typeof TabBar>[0]): HTMLElement {
  if (!activeContainer) {
    activeContainer = document.createElement("div");
    document.body.appendChild(activeContainer);
    activeRoot = createRoot(activeContainer);
  }
  act(() => {
    activeRoot!.render(<TabBar {...props} />);
  });
  return activeContainer;
}

function mockOverflowMetrics(
  el: HTMLElement,
  {
    scrollWidth,
    clientWidth,
    scrollLeft = 0,
  }: { scrollWidth: number; clientWidth: number; scrollLeft?: number },
): void {
  Object.defineProperty(el, "scrollWidth", {
    configurable: true,
    get: () => scrollWidth,
  });
  Object.defineProperty(el, "clientWidth", {
    configurable: true,
    get: () => clientWidth,
  });
  Object.defineProperty(el, "scrollLeft", {
    configurable: true,
    writable: true,
    value: scrollLeft,
  });
}

function mockRect(
  el: Element,
  rect: { left: number; right: number; top?: number; bottom?: number },
): void {
  const top = rect.top ?? 0;
  const bottom = rect.bottom ?? 32;
  const width = rect.right - rect.left;
  const height = bottom - top;
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: rect.left,
      right: rect.right,
      top,
      bottom,
      width,
      height,
      x: rect.left,
      y: top,
      toJSON: () => ({}),
    }),
  });
}

function dispatchPointerEvent(
  target: EventTarget,
  type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
  init: { clientX?: number; clientY?: number; button?: number } = {},
): void {
  const eventInit = {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    button: init.button ?? 0,
  };
  const event =
    typeof PointerEvent !== "undefined"
      ? new PointerEvent(type, eventInit)
      : new MouseEvent(type, eventInit);
  target.dispatchEvent(event);
}

afterEach(() => {
  vi.useRealTimers();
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
  vi.restoreAllMocks();
});

describe("TabBar", () => {
  it("opens new tabs at the rightmost end and calls scrollIntoView on the active tab", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, {
      path: "/docs/one.md",
      name: "one.md",
      content: "# One",
    });
    state = openFileTab(state, {
      path: "/docs/two.md",
      name: "two.md",
      content: "# Two",
    });

    const scrollIntoViewSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewSpy;

    const container = renderTabBar({
      tabs: state.tabs,
      activeTabId: state.activeTabId,
      onSelectTab: () => {},
      onCloseTab: () => {},
    });

    const renderedTabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    expect(renderedTabs).toHaveLength(2);
    expect(renderedTabs[0]?.dataset.tabId).toBe(state.tabs[0]?.id);
    expect(renderedTabs[1]?.dataset.tabId).toBe(state.tabs[1]?.id);
    expect(state.activeTabId).toBe(state.tabs[1]?.id);
    expect(scrollIntoViewSpy).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });

    scrollIntoViewSpy.mockClear();

    state = openFileTab(state, {
      path: "/docs/three.md",
      name: "three.md",
      content: "# Three",
    });

    renderTabBar({
      tabs: state.tabs,
      activeTabId: state.activeTabId,
      onSelectTab: () => {},
      onCloseTab: () => {},
    });

    const updatedTabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    expect(updatedTabs).toHaveLength(3);
    expect(updatedTabs[2]?.dataset.tabId).toBe(state.activeTabId);
    expect(scrollIntoViewSpy).toHaveBeenCalledTimes(1);
    expect(scrollIntoViewSpy.mock.instances[0]).toBe(updatedTabs[2]);
  });

  it("shows left/right scroll buttons when overflowing and calls scrollBy in the expected direction", () => {
    const tabs = [
      makeTab("tab-1", "one.md"),
      makeTab("tab-2", "two.md"),
      makeTab("tab-3", "three.md"),
      makeTab("tab-4", "four.md"),
    ];

    const container = renderTabBar({
      tabs,
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
    });

    const tabList = container.querySelector<HTMLElement>('[role="tablist"]');
    expect(tabList).not.toBeNull();

    // Initially in jsdom, scrollWidth === clientWidth === 0 -> no scroll buttons
    expect(container.querySelector(".tab-scroll-btn-left")).toBeNull();
    expect(container.querySelector(".tab-scroll-btn-right")).toBeNull();

    const scrollBySpy = vi.fn();
    tabList!.scrollBy = scrollBySpy;

    // Simulate horizontal overflow scrolled to the middle
    mockOverflowMetrics(tabList!, {
      scrollWidth: 800,
      clientWidth: 300,
      scrollLeft: 120,
    });

    act(() => {
      tabList!.dispatchEvent(new Event("scroll"));
    });

    const leftBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Scroll tabs left"]',
    );
    const rightBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Scroll tabs right"]',
    );

    expect(leftBtn).not.toBeNull();
    expect(rightBtn).not.toBeNull();

    act(() => {
      leftBtn!.click();
    });
    expect(scrollBySpy).toHaveBeenLastCalledWith({
      left: -200,
      behavior: "smooth",
    });

    act(() => {
      rightBtn!.click();
    });
    expect(scrollBySpy).toHaveBeenLastCalledWith({
      left: 200,
      behavior: "smooth",
    });

    // At the far right, right button hides while left remains visible
    mockOverflowMetrics(tabList!, {
      scrollWidth: 800,
      clientWidth: 300,
      scrollLeft: 500,
    });
    act(() => {
      tabList!.dispatchEvent(new Event("scroll"));
    });
    expect(container.querySelector(".tab-scroll-btn-left")).not.toBeNull();
    expect(container.querySelector(".tab-scroll-btn-right")).toBeNull();
  });

  it("renders French aria-labels for scroll buttons when language is fr", () => {
    const tabs = [makeTab("tab-1", "one.md"), makeTab("tab-2", "two.md")];
    const container = renderTabBar({
      tabs,
      activeTabId: "tab-1",
      language: "fr",
      onSelectTab: () => {},
      onCloseTab: () => {},
    });

    const tabList = container.querySelector<HTMLElement>('[role="tablist"]');
    expect(tabList?.getAttribute("aria-label")).toBe("Documents ouverts");

    mockOverflowMetrics(tabList!, {
      scrollWidth: 600,
      clientWidth: 250,
      scrollLeft: 50,
    });

    act(() => {
      tabList!.dispatchEvent(new Event("scroll"));
    });

    expect(
      container.querySelector('button[aria-label="Défiler les onglets à gauche"]'),
    ).not.toBeNull();
    expect(
      container.querySelector('button[aria-label="Défiler les onglets à droite"]'),
    ).not.toBeNull();
  });

  it("reorders tabs on pointer drag (>= 5px threshold) and suppresses click", () => {
    vi.useFakeTimers();
    const onReorderTab = vi.fn();
    const onSelectTab = vi.fn();
    const tabs = [
      makeTab("tab-1", "one.md"),
      makeTab("tab-2", "two.md"),
      makeTab("tab-3", "three.md"),
    ];

    const container = renderTabBar({
      tabs,
      activeTabId: "tab-1",
      onSelectTab,
      onCloseTab: () => {},
      onReorderTab,
    });

    const renderedTabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    expect(renderedTabs[0]?.hasAttribute("draggable")).toBe(false);
    mockRect(renderedTabs[0]!, { left: 0, right: 100 });
    mockRect(renderedTabs[1]!, { left: 100, right: 200 });
    mockRect(renderedTabs[2]!, { left: 200, right: 300 });

    act(() => {
      dispatchPointerEvent(renderedTabs[0]!, "pointerdown", {
        clientX: 40,
        clientY: 16,
        button: 0,
      });
    });

    // Movement < 5px does not start dragging yet
    act(() => {
      dispatchPointerEvent(window, "pointermove", {
        clientX: 43,
        clientY: 16,
      });
    });
    expect(renderedTabs[0]?.classList.contains("is-dragging")).toBe(false);

    // Movement >= 5px activates dragging and highlights drop target
    act(() => {
      dispatchPointerEvent(window, "pointermove", {
        clientX: 250,
        clientY: 16,
      });
    });
    expect(renderedTabs[0]?.classList.contains("is-dragging")).toBe(true);
    expect(renderedTabs[2]?.classList.contains("is-drop-target")).toBe(true);

    act(() => {
      dispatchPointerEvent(window, "pointerup", {
        clientX: 250,
        clientY: 16,
      });
    });

    expect(onReorderTab).toHaveBeenCalledTimes(1);
    expect(onReorderTab).toHaveBeenCalledWith("tab-1", "tab-3");
    expect(renderedTabs[0]?.classList.contains("is-dragging")).toBe(false);
    expect(renderedTabs[2]?.classList.contains("is-drop-target")).toBe(false);

    // Subsequent synthetic click on release should be suppressed
    act(() => {
      renderedTabs[0]!.click();
    });
    expect(onSelectTab).not.toHaveBeenCalled();

    // After the micro-timeout resets suppression, normal clicks work again
    act(() => {
      vi.advanceTimersByTime(0);
      renderedTabs[1]!.click();
    });
    expect(onSelectTab).toHaveBeenCalledWith("tab-2");
  });

  it("does not reorder tabs when pointer moves less than 5px and allows click selection", () => {
    const onReorderTab = vi.fn();
    const onSelectTab = vi.fn();
    const tabs = [makeTab("tab-1", "one.md"), makeTab("tab-2", "two.md")];

    const container = renderTabBar({
      tabs,
      activeTabId: "tab-1",
      onSelectTab,
      onCloseTab: () => {},
      onReorderTab,
    });

    const renderedTabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    mockRect(renderedTabs[0]!, { left: 0, right: 100 });
    mockRect(renderedTabs[1]!, { left: 100, right: 200 });

    act(() => {
      dispatchPointerEvent(renderedTabs[1]!, "pointerdown", {
        clientX: 150,
        clientY: 16,
        button: 0,
      });
      dispatchPointerEvent(window, "pointermove", {
        clientX: 153,
        clientY: 18,
      });
      dispatchPointerEvent(window, "pointerup", {
        clientX: 153,
        clientY: 18,
      });
      renderedTabs[1]!.click();
    });

    expect(onReorderTab).not.toHaveBeenCalled();
    expect(renderedTabs[1]?.classList.contains("is-dragging")).toBe(false);
    expect(onSelectTab).toHaveBeenCalledWith("tab-2");
  });

  it("cancels pointer drag on pointercancel without reordering", () => {
    const onReorderTab = vi.fn();
    const tabs = [makeTab("tab-1", "one.md"), makeTab("tab-2", "two.md")];

    const container = renderTabBar({
      tabs,
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
      onReorderTab,
    });

    const renderedTabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    mockRect(renderedTabs[0]!, { left: 0, right: 100 });
    mockRect(renderedTabs[1]!, { left: 100, right: 200 });

    act(() => {
      dispatchPointerEvent(renderedTabs[0]!, "pointerdown", {
        clientX: 40,
        clientY: 16,
        button: 0,
      });
      dispatchPointerEvent(window, "pointermove", {
        clientX: 150,
        clientY: 16,
      });
    });
    expect(renderedTabs[0]?.classList.contains("is-dragging")).toBe(true);
    expect(renderedTabs[1]?.classList.contains("is-drop-target")).toBe(true);

    act(() => {
      dispatchPointerEvent(window, "pointercancel");
    });

    expect(onReorderTab).not.toHaveBeenCalled();
    expect(renderedTabs[0]?.classList.contains("is-dragging")).toBe(false);
    expect(renderedTabs[1]?.classList.contains("is-drop-target")).toBe(false);
  });

  it("scrolls tab list after hovering 500ms over scroll arrow while pointer-dragging and clears timer on leave", () => {
    vi.useFakeTimers();

    const tabs = [
      makeTab("tab-1", "one.md"),
      makeTab("tab-2", "two.md"),
      makeTab("tab-3", "three.md"),
    ];

    const container = renderTabBar({
      tabs,
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
      onReorderTab: () => {},
    });

    const tabList = container.querySelector<HTMLElement>('[role="tablist"]')!;
    const scrollBySpy = vi.fn();
    tabList.scrollBy = scrollBySpy;

    mockOverflowMetrics(tabList, {
      scrollWidth: 800,
      clientWidth: 300,
      scrollLeft: 100,
    });
    act(() => {
      tabList.dispatchEvent(new Event("scroll"));
    });

    const renderedTabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    const rightBtn = container.querySelector<HTMLButtonElement>(
      ".tab-scroll-btn-right",
    )!;
    const leftBtn = container.querySelector<HTMLButtonElement>(
      ".tab-scroll-btn-left",
    )!;

    mockRect(leftBtn, { left: 0, right: 28, top: 0, bottom: 32 });
    mockRect(renderedTabs[0]!, { left: 28, right: 128, top: 0, bottom: 32 });
    mockRect(renderedTabs[1]!, { left: 128, right: 228, top: 0, bottom: 32 });
    mockRect(renderedTabs[2]!, { left: 228, right: 328, top: 0, bottom: 32 });
    mockRect(rightBtn, { left: 328, right: 356, top: 0, bottom: 32 });

    // Start pointer-dragging tab-1
    act(() => {
      dispatchPointerEvent(renderedTabs[0]!, "pointerdown", {
        clientX: 60,
        clientY: 16,
        button: 0,
      });
      dispatchPointerEvent(window, "pointermove", {
        clientX: 80,
        clientY: 16,
      });
    });

    // Hover over right arrow, then move away before 500ms -> should NOT scroll
    act(() => {
      dispatchPointerEvent(window, "pointermove", {
        clientX: 340,
        clientY: 16,
      });
    });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(scrollBySpy).not.toHaveBeenCalled();

    act(() => {
      dispatchPointerEvent(window, "pointermove", {
        clientX: 250,
        clientY: 16,
      });
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(scrollBySpy).not.toHaveBeenCalled();

    // Hover over left arrow for 500ms -> scrolls left, and repeats periodically
    act(() => {
      dispatchPointerEvent(window, "pointermove", {
        clientX: 12,
        clientY: 16,
      });
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(scrollBySpy).toHaveBeenCalledTimes(1);
    expect(scrollBySpy).toHaveBeenLastCalledWith({
      left: -200,
      behavior: "smooth",
    });

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(scrollBySpy).toHaveBeenCalledTimes(2);

    // End drag -> stops repeating
    act(() => {
      dispatchPointerEvent(window, "pointerup", {
        clientX: 12,
        clientY: 16,
      });
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(scrollBySpy).toHaveBeenCalledTimes(2);
  });

  it("ignores pointer drag when single tab, onReorderTab is omitted, non-primary button, or on close button", () => {
    // 1. Single tab with onReorderTab -> no drag
    const container1 = renderTabBar({
      tabs: [makeTab("tab-1", "one.md")],
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
      onReorderTab: () => {},
    });
    const tabItem1 = container1.querySelector<HTMLElement>('[role="tab"]')!;
    act(() => {
      dispatchPointerEvent(tabItem1, "pointerdown", { clientX: 10, clientY: 10 });
      dispatchPointerEvent(window, "pointermove", { clientX: 60, clientY: 10 });
    });
    expect(tabItem1.classList.contains("is-dragging")).toBe(false);
    act(() => {
      dispatchPointerEvent(window, "pointerup", { clientX: 60, clientY: 10 });
    });

    // 2. Multiple tabs without onReorderTab -> no drag
    const container2 = renderTabBar({
      tabs: [makeTab("tab-1", "one.md"), makeTab("tab-2", "two.md")],
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
    });
    const tabItem2 = container2.querySelector<HTMLElement>('[role="tab"]')!;
    act(() => {
      dispatchPointerEvent(tabItem2, "pointerdown", { clientX: 10, clientY: 10 });
      dispatchPointerEvent(window, "pointermove", { clientX: 60, clientY: 10 });
    });
    expect(tabItem2.classList.contains("is-dragging")).toBe(false);
    act(() => {
      dispatchPointerEvent(window, "pointerup", { clientX: 60, clientY: 10 });
    });

    // 3. Multiple tabs with onReorderTab, but secondary button or close button -> no drag
    const container3 = renderTabBar({
      tabs: [makeTab("tab-1", "one.md"), makeTab("tab-2", "two.md")],
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
      onReorderTab: () => {},
    });
    const tabItem3 = container3.querySelector<HTMLElement>('[role="tab"]')!;
    const closeBtn = tabItem3.querySelector<HTMLElement>(".tab-close-btn")!;

    act(() => {
      dispatchPointerEvent(tabItem3, "pointerdown", {
        clientX: 10,
        clientY: 10,
        button: 2,
      });
      dispatchPointerEvent(window, "pointermove", { clientX: 60, clientY: 10 });
    });
    expect(tabItem3.classList.contains("is-dragging")).toBe(false);

    act(() => {
      dispatchPointerEvent(closeBtn, "pointerdown", {
        clientX: 10,
        clientY: 10,
        button: 0,
      });
      dispatchPointerEvent(window, "pointermove", { clientX: 60, clientY: 10 });
    });
    expect(tabItem3.classList.contains("is-dragging")).toBe(false);
  });
});
