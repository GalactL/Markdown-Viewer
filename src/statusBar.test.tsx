// @vitest-environment jsdom
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { StatusBar, computeDocumentStats } from "./components/StatusBar.tsx";
import { ZOOM_MAX, ZOOM_MIN, ZOOM_STEP } from "./state/settings.ts";

let activeRoot: Root | null = null;
let activeContainer: HTMLElement | null = null;

function renderStatusBar(
  props: Parameters<typeof StatusBar>[0],
): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  activeContainer = container;

  const root = createRoot(container);
  activeRoot = root;
  act(() => {
    root.render(<StatusBar {...props} />);
  });
  return container;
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

describe("StatusBar", () => {
  it("computes word and line counts for empty and multi-line content", () => {
    expect(computeDocumentStats("")).toEqual({ words: 0, lines: 0 });
    expect(computeDocumentStats("   \n  ")).toEqual({ words: 0, lines: 2 });
    expect(computeDocumentStats("# Title\n\nHello world\nThird line")).toEqual({
      words: 6,
      lines: 4,
    });
  });

  it("displays 0 words · 0 lines when active tab is empty", () => {
    const container = renderStatusBar({
      hasActiveTab: true,
      content: "",
      zoom: 100,
      onChangeZoom: () => {},
    });

    const stat = container.querySelector(".statusbar-stat");
    expect(stat?.textContent).toBe("0 words · 0 lines");
    const reset = container.querySelector(
      'button[aria-label="Reset zoom to 100%"]',
    ) as HTMLButtonElement;
    expect(reset.disabled).toBe(true);
  });

  it("displays word and line counts for multi-line markdown", () => {
    const container = renderStatusBar({
      hasActiveTab: true,
      content: "# Heading\n\nOne two three",
      zoom: 100,
      onChangeZoom: () => {},
    });

    const stat = container.querySelector(".statusbar-stat");
    expect(stat?.textContent).toBe("5 words · 3 lines");
  });

  it("displays a subtle hint when no tab is active", () => {
    const container = renderStatusBar({
      hasActiveTab: false,
      content: "",
      zoom: 100,
      onChangeZoom: () => {},
    });

    const stat = container.querySelector(".statusbar-stat");
    expect(stat?.textContent).toBe("Ctrl+Wheel / Ctrl+± to zoom");
  });

  it("handles zoom out, reset, and zoom in clicks", () => {
    const calls: number[] = [];
    const container = renderStatusBar({
      hasActiveTab: true,
      content: "hello",
      zoom: 120,
      onChangeZoom: (next) => calls.push(next),
    });

    const zoomOut = container.querySelector(
      'button[aria-label="Zoom out"]',
    ) as HTMLButtonElement;
    const reset = container.querySelector(
      'button[aria-label="Reset zoom to 100%"]',
    ) as HTMLButtonElement;
    const zoomIn = container.querySelector(
      'button[aria-label="Zoom in"]',
    ) as HTMLButtonElement;

    expect(reset.textContent).toBe("120%");
    expect(reset.disabled).toBe(false);
    expect(zoomOut.disabled).toBe(false);
    expect(zoomIn.disabled).toBe(false);

    act(() => {
      zoomOut.click();
      reset.click();
      zoomIn.click();
    });

    expect(calls).toEqual([120 - ZOOM_STEP, 100, 120 + ZOOM_STEP]);
  });

  it("disables zoom out at ZOOM_MIN and zoom in at ZOOM_MAX", () => {
    const minContainer = renderStatusBar({
      hasActiveTab: true,
      content: "hello",
      zoom: ZOOM_MIN,
      onChangeZoom: () => {},
    });
    const minOut = minContainer.querySelector(
      'button[aria-label="Zoom out"]',
    ) as HTMLButtonElement;
    const minIn = minContainer.querySelector(
      'button[aria-label="Zoom in"]',
    ) as HTMLButtonElement;
    expect(minOut.disabled).toBe(true);
    expect(minIn.disabled).toBe(false);

    act(() => {
      activeRoot!.unmount();
      activeRoot = null;
    });

    const maxContainer = renderStatusBar({
      hasActiveTab: true,
      content: "hello",
      zoom: ZOOM_MAX,
      onChangeZoom: () => {},
    });
    const maxOut = maxContainer.querySelector(
      'button[aria-label="Zoom out"]',
    ) as HTMLButtonElement;
    const maxIn = maxContainer.querySelector(
      'button[aria-label="Zoom in"]',
    ) as HTMLButtonElement;
    expect(maxOut.disabled).toBe(false);
    expect(maxIn.disabled).toBe(true);
  });
});
