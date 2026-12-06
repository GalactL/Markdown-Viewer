// @vitest-environment jsdom
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// ProseMirror calls getClientRects / getBoundingClientRect during selection scroll
// calculations, which jsdom does not implement by default.
if (typeof DOMRect === "undefined") {
  (globalThis as { DOMRect?: unknown }).DOMRect = class DOMRect {
    constructor(
      public x = 0,
      public y = 0,
      public width = 0,
      public height = 0,
    ) {}
    get top() {
      return this.y;
    }
    get left() {
      return this.x;
    }
    get right() {
      return this.x + this.width;
    }
    get bottom() {
      return this.y + this.height;
    }
    toJSON() {
      return {
        x: this.x,
        y: this.y,
        width: this.width,
        height: this.height,
        top: this.top,
        left: this.left,
        right: this.right,
        bottom: this.bottom,
      };
    }
  };
}
const emptyRectList = (): DOMRectList =>
  ({
    length: 0,
    item: () => null,
    [Symbol.iterator]: function* () {},
  }) as unknown as DOMRectList;

if (typeof Range !== "undefined" && !Range.prototype.getClientRects) {
  Range.prototype.getClientRects = emptyRectList;
}
if (typeof Range !== "undefined" && !Range.prototype.getBoundingClientRect) {
  Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
}
if (typeof Element !== "undefined" && !Element.prototype.getClientRects) {
  Element.prototype.getClientRects = emptyRectList;
}

import { afterEach, describe, expect, it, vi } from "vitest";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { RichEditor, sanitizeLinkUrl } from "./components/RichEditor.tsx";
import { Toolbar } from "./components/Toolbar.tsx";
import { App } from "./App.tsx";
import {
  createInitialTabsState,
  cycleTabMode,
  openFileTab,
  setTabMode,
  type TabMode,
} from "./state/tabs.ts";

let activeRoot: Root | null = null;
let activeContainer: HTMLElement | null = null;

function mount(element: React.ReactElement): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  activeContainer = container;

  const root = createRoot(container);
  activeRoot = root;
  act(() => {
    root.render(element);
  });
  return container;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value",
  )?.set;
  nativeSetter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function selectAllInProseMirror(container: HTMLElement): void {
  const pm = container.querySelector<HTMLElement>(".ProseMirror");
  if (!pm) {
    throw new Error("ProseMirror element not found");
  }
  pm.focus();
  pm.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "a",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    }),
  );
}

function clickButton(container: HTMLElement, ariaLabel: string): void {
  const btn = container.querySelector<HTMLButtonElement>(
    `button[aria-label="${ariaLabel}"]`,
  );
  if (!btn) {
    throw new Error(`Button with aria-label="${ariaLabel}" not found`);
  }
  act(() => {
    btn.click();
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
});

describe("tabs 3-mode state helpers", () => {
  it("supports reader, rich, and split modes via openFileTab, setTabMode, and cycleTabMode", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, {
      path: "/docs/note.md",
      name: "note.md",
      content: "# Note",
      mode: "rich",
    });
    const tabId = state.tabs[0].id;
    expect(state.tabs[0].mode).toBe("rich");

    state = setTabMode(state, tabId, "reader");
    expect(state.tabs[0].mode).toBe("reader");

    state = cycleTabMode(state, tabId);
    expect(state.tabs[0].mode).toBe("rich");

    state = cycleTabMode(state, tabId);
    expect(state.tabs[0].mode).toBe("split");

    state = cycleTabMode(state, tabId);
    expect(state.tabs[0].mode).toBe("reader");
  });
});

describe("Toolbar 3-mode selector", () => {
  it("renders Reader, Rich, and Split buttons and calls onSelectMode", () => {
    const onSelectMode = vi.fn<(mode: TabMode) => void>();

    const container = mount(
      <Toolbar
        hasActiveTab={true}
        isDirty={false}
        mode="reader"
        isOutlineOpen={false}
        isSearchOpen={false}
        resolvedTheme="light"
        zoom={100}
        onChangeZoom={vi.fn()}
        onOpenFile={vi.fn()}
        onSaveFile={vi.fn()}
        onSelectMode={onSelectMode}
        onToggleOutline={vi.fn()}
        onToggleSearch={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenSettings={vi.fn()}
      />,
    );

    const readerBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Reader mode"]',
    )!;
    const richBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Visual edit mode"]',
    )!;
    const splitBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Split edit mode"]',
    )!;

    expect(readerBtn.getAttribute("aria-pressed")).toBe("true");
    expect(richBtn.getAttribute("aria-pressed")).toBe("false");
    expect(splitBtn.getAttribute("aria-pressed")).toBe("false");
    expect(readerBtn.disabled).toBe(false);
    expect(richBtn.disabled).toBe(false);
    expect(splitBtn.disabled).toBe(false);

    act(() => {
      richBtn.click();
      splitBtn.click();
      readerBtn.click();
    });

    expect(onSelectMode.mock.calls.map(([m]) => m)).toEqual([
      "rich",
      "split",
      "reader",
    ]);
  });

  it("disables mode buttons when no tab is active and falls back to onToggleMode when onSelectMode is omitted", () => {
    const onToggleMode = vi.fn();

    const container = mount(
      <Toolbar
        hasActiveTab={false}
        isDirty={false}
        mode="reader"
        isOutlineOpen={false}
        isSearchOpen={false}
        resolvedTheme="light"
        zoom={100}
        onChangeZoom={vi.fn()}
        onOpenFile={vi.fn()}
        onSaveFile={vi.fn()}
        onToggleMode={onToggleMode}
        onToggleOutline={vi.fn()}
        onToggleSearch={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenSettings={vi.fn()}
      />,
    );

    const richBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Visual edit mode"]',
    )!;
    expect(richBtn.disabled).toBe(true);

    act(() => {
      activeRoot!.render(
        <Toolbar
          hasActiveTab={true}
          isDirty={false}
          mode="reader"
          isOutlineOpen={false}
          isSearchOpen={false}
          resolvedTheme="light"
          zoom={100}
          onChangeZoom={vi.fn()}
          onOpenFile={vi.fn()}
          onSaveFile={vi.fn()}
          onToggleMode={onToggleMode}
          onToggleOutline={vi.fn()}
          onToggleSearch={vi.fn()}
          onToggleTheme={vi.fn()}
          onOpenSettings={vi.fn()}
        />,
      );
    });

    act(() => {
      richBtn.click();
    });
    expect(onToggleMode).toHaveBeenCalledTimes(1);
  });
});

describe("sanitizeLinkUrl", () => {
  it("accepts safe URLs and rejects dangerous protocols", () => {
    expect(sanitizeLinkUrl("https://example.com")).toBe("https://example.com/");
    expect(sanitizeLinkUrl("example.com/docs")).toBe(
      "https://example.com/docs",
    );
    expect(sanitizeLinkUrl("mailto:test@example.com")).toBe(
      "mailto:test@example.com",
    );
    expect(sanitizeLinkUrl("#section-1")).toBe("#section-1");
    expect(sanitizeLinkUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeLinkUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeLinkUrl("   ")).toBeNull();
  });
});

describe("RichEditor", () => {
  it("renders formatted Markdown without raw syntax markers and applies zoom", () => {
    const markdown = [
      "# Main Heading",
      "",
      "This is **bold text**, *italic text*, and ~~struck~~ with `inline()`.",
      "",
      "- [x] Completed task",
      "- [ ] Pending task",
    ].join("\n");

    const onChange = vi.fn();
    const container = mount(
      <RichEditor content={markdown} zoom={125} onChange={onChange} />,
    );

    const pm = container.querySelector<HTMLElement>(".ProseMirror")!;
    expect(pm).toBeTruthy();
    expect(pm.classList.contains("markdown-body")).toBe(true);

    // Visual formatting rendered without raw Markdown punctuation
    expect(pm.querySelector("h1")?.textContent).toBe("Main Heading");
    expect(pm.querySelector("strong")?.textContent).toBe("bold text");
    expect(pm.querySelector("em")?.textContent).toBe("italic text");
    expect(pm.querySelector("s")?.textContent).toBe("struck");
    expect(pm.querySelector("code")?.textContent).toBe("inline()");
    expect(pm.textContent).not.toContain("**bold text**");
    expect(pm.textContent).not.toContain("~~struck~~");

    // Task list rendered with checkboxes
    const taskList = pm.querySelector('ul[data-type="taskList"]');
    expect(taskList).toBeTruthy();
    const checkboxes = pm.querySelectorAll<HTMLInputElement>(
      'ul[data-type="taskList"] input[type="checkbox"]',
    );
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0].checked).toBe(true);
    expect(checkboxes[1].checked).toBe(false);

    // Zoom applied
    const zoomStage = container.querySelector<HTMLElement>(
      ".rich-editor-zoom-stage",
    )!;
    expect(zoomStage.style.zoom).toBe("1.25");

    // Initial mount must not emit spurious onChange
    expect(onChange).not.toHaveBeenCalled();
  });

  it("applies inline formatting (Bold, Italic, Strikethrough, Inline code) and emits valid Markdown", () => {
    const emitted: string[] = [];
    const container = mount(
      <RichEditor
        content="Hello world"
        zoom={100}
        onChange={(md) => emitted.push(md)}
      />,
    );

    // Bold
    act(() => {
      selectAllInProseMirror(container);
    });
    clickButton(container, "Bold (Ctrl+B)");
    expect(emitted.at(-1)).toBe("**Hello world**");
    expect(
      container
        .querySelector('button[aria-label="Bold (Ctrl+B)"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");

    // Unbold, then Italic
    clickButton(container, "Bold (Ctrl+B)");
    clickButton(container, "Italic (Ctrl+I)");
    expect(emitted.at(-1)).toBe("*Hello world*");
    expect(
      container
        .querySelector('button[aria-label="Italic (Ctrl+I)"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");

    // Unitalic, then Strikethrough
    clickButton(container, "Italic (Ctrl+I)");
    clickButton(container, "Strikethrough");
    expect(emitted.at(-1)).toBe("~~Hello world~~");

    // Unstrike, then Inline code
    clickButton(container, "Strikethrough");
    clickButton(container, "Inline code");
    expect(emitted.at(-1)).toBe("`Hello world`");
  });

  it("applies block formatting (H1-H3, Bullet list, Ordered list, Checklist, Blockquote, Code block) and supports Undo/Redo", () => {
    const emitted: string[] = [];
    const container = mount(
      <RichEditor
        content="Sample line"
        zoom={100}
        onChange={(md) => emitted.push(md)}
      />,
    );

    const undoBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Undo (Ctrl+Z)"]',
    )!;
    const redoBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Redo (Ctrl+Y)"]',
    )!;
    expect(undoBtn.disabled).toBe(true);
    expect(redoBtn.disabled).toBe(true);

    // Headings H1 -> H2 -> H3
    clickButton(container, "Heading 1");
    expect(emitted.at(-1)).toBe("# Sample line");
    expect(undoBtn.disabled).toBe(false);

    clickButton(container, "Heading 2");
    expect(emitted.at(-1)).toBe("## Sample line");

    clickButton(container, "Heading 3");
    expect(emitted.at(-1)).toBe("### Sample line");

    // Undo reverts grouped heading changes back to original paragraph; Redo restores H3
    clickButton(container, "Undo (Ctrl+Z)");
    expect(emitted.at(-1)).toBe("Sample line");
    expect(redoBtn.disabled).toBe(false);

    clickButton(container, "Redo (Ctrl+Y)");
    expect(emitted.at(-1)).toBe("### Sample line");

    // Reset back to paragraph then test lists, quote, code block
    clickButton(container, "Heading 3");
    expect(emitted.at(-1)).toBe("Sample line");

    clickButton(container, "Bullet list");
    expect(emitted.at(-1)).toBe("- Sample line");

    clickButton(container, "Ordered list");
    expect(emitted.at(-1)).toBe("1. Sample line");

    clickButton(container, "Checklist");
    expect(emitted.at(-1)).toBe("- [ ] Sample line");

    clickButton(container, "Checklist");
    clickButton(container, "Blockquote");
    expect(emitted.at(-1)).toBe("> Sample line");

    clickButton(container, "Blockquote");
    clickButton(container, "Code block");
    expect(emitted.at(-1)).toContain("```");
    expect(emitted.at(-1)).toContain("Sample line");
  });

  it("inserts, validates, and removes links through the link popover", () => {
    const emitted: string[] = [];
    const container = mount(
      <RichEditor
        content="Visit site"
        zoom={100}
        onChange={(md) => emitted.push(md)}
      />,
    );

    act(() => {
      selectAllInProseMirror(container);
    });
    clickButton(container, "Insert or edit link");

    const input = container.querySelector<HTMLInputElement>(".rich-link-input")!;
    expect(input).toBeTruthy();

    // Reject javascript: URL
    act(() => {
      setInputValue(input, "javascript:alert(1)");
    });
    clickButton(container, "Apply link");
    expect(container.querySelector(".rich-link-error")).toBeTruthy();
    expect(emitted).toHaveLength(0);

    // Apply valid URL
    act(() => {
      setInputValue(input, "https://example.com");
    });
    clickButton(container, "Apply link");
    expect(emitted.at(-1)).toBe("[Visit site](https://example.com/)");

    // Re-open popover on active link and remove it
    act(() => {
      selectAllInProseMirror(container);
    });
    clickButton(container, "Insert or edit link");
    clickButton(container, "Remove link");
    expect(emitted.at(-1)).toBe("Visit site");
  });

  it("syncs external content updates without feedback loops and invokes onSave on Ctrl+S", () => {
    const onChange = vi.fn();
    const onSave = vi.fn();

    function ControlledWrapper() {
      const [md, setMd] = useState("Initial text");
      return (
        <div>
          <button
            type="button"
            data-testid="external-update"
            onClick={() => setMd("# Reloaded from disk")}
          >
            Reload
          </button>
          <RichEditor
            content={md}
            zoom={100}
            onChange={(next) => {
              onChange(next);
              setMd(next);
            }}
            onSave={onSave}
          />
        </div>
      );
    }

    const container = mount(<ControlledWrapper />);
    const pm = container.querySelector<HTMLElement>(".ProseMirror")!;

    // User edit should emit once without re-triggering setContent loop
    clickButton(container, "Heading 1");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith("# Initial text");

    // External content reload should update DOM without firing onChange
    const reloadBtn = container.querySelector<HTMLButtonElement>(
      '[data-testid="external-update"]',
    )!;
    act(() => {
      reloadBtn.click();
    });
    expect(pm.querySelector("h1")?.textContent).toBe("Reloaded from disk");
    expect(onChange).toHaveBeenCalledTimes(1);

    // Ctrl+S inside editor triggers onSave
    act(() => {
      pm.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "s",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

describe("App 3-mode integration (Reader / Rich / Split)", () => {
  it("switches an open tab between Reader, Rich, and Split, preserves Rich edits in Split, and saves on Ctrl+S", async () => {
    const container = mount(<App />);

    // Open a Markdown file via drag-and-drop fallback
    const file = new File(["Hello world"], "notes.md", {
      type: "text/markdown",
    });
    const input = container.querySelector<HTMLInputElement>(
      'input[type="file"]',
    )!;
    Object.defineProperty(input, "files", {
      value: [file],
      configurable: true,
    });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 30));
    });

    // Starts in Reader mode
    expect(
      container
        .querySelector('button[aria-label="Reader mode"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");
    expect(container.querySelector(".reader-article")).toBeTruthy();

    // Switch to Rich mode via Toolbar
    clickButton(container, "Visual edit mode");
    expect(
      container
        .querySelector('button[aria-label="Visual edit mode"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");
    expect(container.querySelector(".rich-editor-container")).toBeTruthy();

    // Format paragraph as Heading 1 inside RichEditor
    clickButton(container, "Heading 1");

    // Tab should now be dirty (Save button enabled)
    const saveBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Save file (Ctrl+S)"]',
    )!;
    expect(saveBtn.disabled).toBe(false);

    // Switch to Split mode and verify raw Markdown source reflects Rich edit
    clickButton(container, "Split edit mode");
    expect(
      container
        .querySelector('button[aria-label="Split edit mode"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");
    expect(container.querySelector(".split-editor-container")?.textContent).toContain(
      "# Hello world",
    );

    // Ctrl+E cycles Split -> Reader -> Rich
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          bubbles: true,
        }),
      );
    });
    expect(
      container
        .querySelector('button[aria-label="Reader mode"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "e",
          ctrlKey: true,
          bubbles: true,
        }),
      );
    });
    expect(
      container
        .querySelector('button[aria-label="Visual edit mode"]')
        ?.getAttribute("aria-pressed"),
    ).toBe("true");

    // Ctrl+S saves the dirty tab cleanly
    const pm = container.querySelector<HTMLElement>(".ProseMirror")!;
    act(() => {
      pm.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "s",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    expect(saveBtn.disabled).toBe(true);
  });
});
