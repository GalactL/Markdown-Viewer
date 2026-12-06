# Spec: Active Startup Tab for Opened `.md` File

- **Date**: 2026-12-05
- **Route**: Bounded
- **Status**: Accepted
- **Tracker**: https://github.com/GalactL/Markdown-Viewer/issues/16

## Problem & Desired Outcome

When `Markdown Viewer` is launched by opening a `.md` or `.markdown` file (via Windows file association or CLI argument) while `restoreTabs` is enabled (the default in `src/state/settings.ts`), `loadInitialFiles()` in `src/App.tsx` currently opens `get_initial_files` *before* `loadRestoredTabPaths()`. Because each `openFile` call activates the newly opened tab, the last restored tab steals focus and the user does not see the `.md` file they just opened.

**Desired outcome**: Restored tabs remain open in the background, and the `.md` file opened at startup is the active tab (`activeTabId`).

## Scope

### In Scope
- Update startup tab loading order / active-tab selection in `src/App.tsx` (`loadInitialFiles`) so that:
  1. When `restoreTabs` is enabled and `get_initial_files` returns one or more paths, restored tabs are still loaded, and the opened `.md` file from `get_initial_files` ends up as the active tab.
  2. If the opened `.md` file was already in the restored tab list, it is activated without creating a duplicate tab (`openFileTab` deduplication).
  3. If `get_initial_files` returns no paths, normal `restoreTabs` behavior is unchanged (last restored tab or default behavior).
- Add **"Close all tabs" / "Fermer tous les onglets"** to the tab right-click context menu (`buildTabContextMenuItems` in `src/App.tsx` + `src/i18n/translations.ts`), keeping the single-tab "Close" flow untouched:
  1. If no tab is dirty, closes all tabs immediately.
  2. If any tab is dirty (`isDirty`), shows a confirmation modal with **Cancel**, **Close All Without Saving**, and **Save All & Close** (if any Save / Save As is cancelled or fails, aborts closing remaining dirty tabs so no work is lost).
- Make the left **`OutlineSidebar`** horizontally resizable via a drag handle on its right edge (shrink left / expand right, clamped e.g. `160px`–`520px`, default `250px`), persisted in `localStorage` (`"md-viewer:outline-width"`).
- Add/update unit or component tests covering startup with both `initialPaths` and `restoreTabs` enabled, "Close all tabs" (clean + dirty save/discard/cancel), and sidebar resize persistence.

### Out of Scope
- Single-instance IPC / opening files into an already-running window (separate concern).
- Changing `localStorage` persistence format for `"md-viewer:open-tabs"`.

## Constraints & Invariants
- `hasRestoredTabsRef.current = true` must still only be set after both `get_initial_files` and `loadRestoredTabPaths()` complete, so `"md-viewer:open-tabs"` is not overwritten mid-startup.
- Cancellation (`cancelled` flag on unmount) must continue to abort pending async reads cleanly.

## Acceptance Scenarios
1. **File opened at startup with `restoreTabs: true`**: `savedPaths` has `["a.md", "b.md"]` and `get_initial_files` returns `["c.md"]`. After startup, all three tabs (`a.md`, `b.md`, `c.md`) are open, and `c.md` is the active tab.
2. **Opened file already in restored tabs**: `savedPaths` has `["a.md", "b.md"]` and `get_initial_files` returns `["a.md"]`. After startup, `a.md` and `b.md` are open (no duplicate `a.md`), and `a.md` is the active tab.
3. **Normal launch (no CLI file) with `restoreTabs: true`**: `savedPaths` has `["a.md", "b.md"]` and `get_initial_files` returns `[]`. Restored tabs open normally.

## Verification
- Automated tests (`npm test` / Vitest) covering `loadInitialFiles` / startup tab activation with mocked `get_initial_files` and `localStorage` restored tabs.
- Typecheck and build (`npm run build` / `tsc`).
