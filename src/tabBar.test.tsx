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

  it("reorders tabs on drag and drop", () => {
    const onReorderTab = vi.fn();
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
      onReorderTab,
    });

    const renderedTabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
    expect(renderedTabs[0]?.getAttribute("draggable")).toBe("true");

    act(() => {
      renderedTabs[0]!.dispatchEvent(
        new Event("dragstart", { bubbles: true, cancelable: true }),
      );
    });
    expect(renderedTabs[0]?.classList.contains("is-dragging")).toBe(true);

    act(() => {
      renderedTabs[2]!.dispatchEvent(
        new Event("dragover", { bubbles: true, cancelable: true }),
      );
    });
    expect(renderedTabs[2]?.classList.contains("is-drop-target")).toBe(true);

    act(() => {
      renderedTabs[2]!.dispatchEvent(
        new Event("drop", { bubbles: true, cancelable: true }),
      );
    });

    expect(onReorderTab).toHaveBeenCalledTimes(1);
    expect(onReorderTab).toHaveBeenCalledWith("tab-1", "tab-3");
    expect(renderedTabs[0]?.classList.contains("is-dragging")).toBe(false);
    expect(renderedTabs[2]?.classList.contains("is-drop-target")).toBe(false);
  });

  it("scrolls tab list after hovering 500ms over scroll arrow while dragging and clears timer on dragleave", () => {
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

    // Start dragging tab-1
    act(() => {
      renderedTabs[0]!.dispatchEvent(
        new Event("dragstart", { bubbles: true, cancelable: true }),
      );
    });

    // Hover over right arrow, then leave before 500ms -> should NOT scroll
    act(() => {
      rightBtn.dispatchEvent(
        new Event("dragenter", { bubbles: true, cancelable: true }),
      );
    });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(scrollBySpy).not.toHaveBeenCalled();

    act(() => {
      rightBtn.dispatchEvent(
        new Event("dragleave", { bubbles: true, cancelable: true }),
      );
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(scrollBySpy).not.toHaveBeenCalled();

    // Hover over left arrow for 500ms -> scrolls left, and repeats periodically
    act(() => {
      leftBtn.dispatchEvent(
        new Event("dragenter", { bubbles: true, cancelable: true }),
      );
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
      renderedTabs[0]!.dispatchEvent(
        new Event("dragend", { bubbles: true, cancelable: true }),
      );
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(scrollBySpy).toHaveBeenCalledTimes(2);
  });

  it("verifies draggable is false when tabs.length === 1 or onReorderTab is omitted, and true when tabs.length > 1 with onReorderTab", () => {
    // 1. Single tab with onReorderTab -> draggable should be false (draggable={false})
    const container1 = renderTabBar({
      tabs: [makeTab("tab-1", "one.md")],
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
      onReorderTab: () => {},
    });
    const tabItem1 = container1.querySelector<HTMLElement>('[role="tab"]')!;
    expect(tabItem1.getAttribute("draggable")).toBe("false");

    // 2. Multiple tabs without onReorderTab -> draggable should be false
    const container2 = renderTabBar({
      tabs: [makeTab("tab-1", "one.md"), makeTab("tab-2", "two.md")],
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
    });
    const tabItem2 = container2.querySelector<HTMLElement>('[role="tab"]')!;
    expect(tabItem2.getAttribute("draggable")).toBe("false");

    // 3. Multiple tabs with onReorderTab -> draggable should be true
    const container3 = renderTabBar({
      tabs: [makeTab("tab-1", "one.md"), makeTab("tab-2", "two.md")],
      activeTabId: "tab-1",
      onSelectTab: () => {},
      onCloseTab: () => {},
      onReorderTab: () => {},
    });
    const tabItem3 = container3.querySelector<HTMLElement>('[role="tab"]')!;
    expect(tabItem3.getAttribute("draggable")).toBe("true");
  });
});
