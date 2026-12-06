import { describe, expect, it } from "vitest";
import {
  MAX_RECENT_FILES,
  closeTab,
  createInitialTabsState,
  markTabSaved,
  openFileTab,
  reorderTab,
  toggleTabMode,
  updateTabContent,
} from "../tabs.ts";

describe("tabs state helpers", () => {
  it("deduplicates open tabs by path and activates the existing tab", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, {
      path: "/docs/readme.md",
      name: "readme.md",
      content: "# Readme",
      dir: "/docs",
    });
    const firstTabId = state.tabs[0].id;

    state = openFileTab(state, {
      path: "/docs/notes.md",
      name: "notes.md",
      content: "# Notes",
      dir: "/docs",
    });
    expect(state.tabs).toHaveLength(2);
    expect(state.activeTabId).toBe(state.tabs[1].id);

    // Re-opening an already open path activates it without duplicating
    state = openFileTab(state, {
      path: "/docs/readme.md",
      name: "readme.md",
      content: "# Readme",
      dir: "/docs",
    });
    expect(state.tabs).toHaveLength(2);
    expect(state.activeTabId).toBe(firstTabId);
    expect(state.recentFiles[0]?.path).toBe("/docs/readme.md");
  });

  it("caps recentFiles at 10 items, deduplicated and ordered most recent first", () => {
    let state = createInitialTabsState();
    for (let i = 1; i <= 12; i += 1) {
      state = openFileTab(state, {
        path: `/docs/file-${i}.md`,
        name: `file-${i}.md`,
        content: `# File ${i}`,
        dir: "/docs",
      });
    }

    expect(state.recentFiles).toHaveLength(MAX_RECENT_FILES);
    expect(state.recentFiles[0].path).toBe("/docs/file-12.md");
    expect(state.recentFiles[MAX_RECENT_FILES - 1].path).toBe(
      "/docs/file-3.md",
    );

    // Re-opening an older file moves it to the top without exceeding 10
    state = openFileTab(state, {
      path: "/docs/file-5.md",
      name: "file-5.md",
      content: "# File 5",
      dir: "/docs",
    });
    expect(state.recentFiles).toHaveLength(MAX_RECENT_FILES);
    expect(state.recentFiles[0].path).toBe("/docs/file-5.md");
    expect(
      state.recentFiles.filter((item) => item.path === "/docs/file-5.md"),
    ).toHaveLength(1);
  });

  it("requires confirmation when closing a dirty tab unless force is true", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, {
      path: "/docs/draft.md",
      name: "draft.md",
      content: "Initial",
      dir: "/docs",
    });
    const tabId = state.tabs[0].id;

    state = updateTabContent(state, tabId, "Initial + edited");
    expect(state.tabs[0].isDirty).toBe(true);

    // Closing without force must keep the tab open and request confirmation
    const blocked = closeTab(state, tabId);
    expect(blocked.needsConfirm).toBe(true);
    expect(blocked.nextState.tabs).toHaveLength(1);
    expect(blocked.nextState.activeTabId).toBe(tabId);

    // Closing with force closes the tab cleanly
    const forced = closeTab(state, tabId, true);
    expect(forced.needsConfirm).toBe(false);
    expect(forced.nextState.tabs).toHaveLength(0);
    expect(forced.nextState.activeTabId).toBeNull();
  });

  it("closes a clean tab immediately and selects a neighbor tab", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, {
      path: "/docs/a.md",
      name: "a.md",
      content: "A",
    });
    state = openFileTab(state, {
      path: "/docs/b.md",
      name: "b.md",
      content: "B",
    });
    const firstId = state.tabs[0].id;
    const secondId = state.tabs[1].id;

    const result = closeTab(state, secondId);
    expect(result.needsConfirm).toBe(false);
    expect(result.nextState.tabs).toHaveLength(1);
    expect(result.nextState.activeTabId).toBe(firstId);
  });

  it("tracks dirty state transitions through updateTabContent and markTabSaved", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, {
      path: null,
      name: "Untitled.md",
      content: "Hello",
    });
    const tabId = state.tabs[0].id;
    expect(state.tabs[0].isDirty).toBe(false);

    // Modifying content marks dirty
    state = updateTabContent(state, tabId, "Hello world");
    expect(state.tabs[0].isDirty).toBe(true);

    // Reverting back to savedContent clears dirty
    state = updateTabContent(state, tabId, "Hello");
    expect(state.tabs[0].isDirty).toBe(false);

    // Modifying again and saving updates savedContent, path, name, and clears dirty
    state = updateTabContent(state, tabId, "Hello saved");
    expect(state.tabs[0].isDirty).toBe(true);

    state = markTabSaved(
      state,
      tabId,
      "/docs/saved.md",
      "saved.md",
      "/docs",
    );
    expect(state.tabs[0].isDirty).toBe(false);
    expect(state.tabs[0].savedContent).toBe("Hello saved");
    expect(state.tabs[0].path).toBe("/docs/saved.md");
    expect(state.tabs[0].name).toBe("saved.md");
    expect(state.recentFiles[0]?.path).toBe("/docs/saved.md");
  });

  it("toggles tab mode between reader and split", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, {
      path: "/docs/doc.md",
      name: "doc.md",
      content: "# Doc",
    });
    const tabId = state.tabs[0].id;
    expect(state.tabs[0].mode).toBe("reader");

    state = toggleTabMode(state, tabId);
    expect(state.tabs[0].mode).toBe("split");

    state = toggleTabMode(state, tabId);
    expect(state.tabs[0].mode).toBe("reader");
  });

  it("reorders tabs via reorderTab and ignores no-ops or missing IDs", () => {
    let state = createInitialTabsState();
    state = openFileTab(state, { path: "/docs/a.md", name: "a.md", content: "A" });
    state = openFileTab(state, { path: "/docs/b.md", name: "b.md", content: "B" });
    state = openFileTab(state, { path: "/docs/c.md", name: "c.md", content: "C" });

    const [a, b, c] = state.tabs;

    // Move first tab to third position
    const movedRight = reorderTab(state, a.id, c.id);
    expect(movedRight.tabs.map((t) => t.id)).toEqual([b.id, c.id, a.id]);

    // Move third tab back to first position
    const movedLeft = reorderTab(movedRight, a.id, b.id);
    expect(movedLeft.tabs.map((t) => t.id)).toEqual([a.id, b.id, c.id]);

    // No-op for same ID or missing IDs
    expect(reorderTab(state, a.id, a.id)).toBe(state);
    expect(reorderTab(state, "missing", b.id)).toBe(state);
    expect(reorderTab(state, a.id, "missing")).toBe(state);
  });
});
