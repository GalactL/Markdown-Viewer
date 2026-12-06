# Spec: Open Containing Folder via Right-Click Context Menu

- **Date**: 2026-12-01
- **Status**: Accepted
- **Route**: Bounded

## Outcome
Users can right-click any `.md` document tab in `TabBar` or any recent file item on the welcome screen to open a context menu and reveal the file's containing folder in the OS file manager (with the `.md` file selected when supported), copy its full path, or close the tab.

## Verified Current Behavior
- `src/components/TabBar.tsx` renders open tabs (`.tab-item`) with click selection, middle-click close, and keyboard selection, but no `onContextMenu` handler or context menu.
- `src/App.tsx` renders `recentFiles` (`RecentFile[]` with `path`, `name`, `dir?`) on the welcome/empty screen, with no context menu.
- `src-tauri/src/commands.rs` already spawns OS-native handlers via `std::process::Command` in `open_external_url`, and `src-tauri/src/lib.rs` registers commands in `tauri::generate_handler!`.

## In Scope
1. **Rust Tauri command (`reveal_in_folder`)** in `src-tauri/src/commands.rs` + registration in `src-tauri/src/lib.rs`:
   - Accepts `path: String`.
   - Validates that `path` is non-empty and exists (or has an existing parent directory), returning `Err(String)` on invalid/missing paths.
   - OS behavior:
     - Windows: `explorer /select,<path>`
     - macOS: `open -R <path>`
     - Linux/other Unix: `xdg-open <parent_dir>`
   - Unit tests in `src-tauri/src/commands.rs` validating path resolution / error handling for empty or non-existent paths without spawning an OS file manager window during tests.
2. **Reusable Context Menu UI** (`src/components/ContextMenu.tsx` or integrated component + styles in `src/styles/app.css`):
   - Positioned at pointer `(x, y)` and clamped within the viewport so it never clips off-screen.
   - Dismisses on outside click (`mousedown`/`pointerdown`), `Escape`, window blur/scroll, or after selecting an enabled item.
   - Accessible roles (`role="menu"`, `role="menuitem"`, keyboard navigation/Escape, disabled state).
   - Respects existing theme CSS variables (`--bg-elevated`, `--border-color`, `--text-primary`, etc.) and `prefers-reduced-motion: reduce`.
3. **TabBar right-click integration (`src/components/TabBar.tsx` + `src/App.tsx`)**:
   - Right-clicking a `.tab-item` opens the context menu with:
     - **Open containing folder** (disabled when `tab.path === null` or outside Tauri runtime)
     - **Copy path** (disabled when `tab.path === null`)
     - **Close** (closes the tab via `onCloseTab(tab.id)`)
4. **Recent Files right-click integration (`src/App.tsx`)**:
   - Right-clicking a recent file entry on the welcome screen opens the context menu with:
     - **Open containing folder** (disabled outside Tauri runtime)
     - **Copy path**

## Non-Goals
- Multi-select tab operations ("Close all", "Close others", "Close to the right").
- Customizing OS file manager preferences.
- Opening folders for unsaved/in-memory tabs (`tab.path === null`).

## Acceptance Scenarios & Evidence
1. Right-clicking an open tab with a disk `path` shows the context menu with enabled "Open containing folder", "Copy path", and "Close". -> Verified by Vitest component/unit tests.
2. Right-clicking an unsaved tab (`tab.path === null`) shows "Open containing folder" and "Copy path" disabled, while "Close" remains enabled. -> Verified by Vitest test.
3. Right-clicking a recent file on the welcome screen shows "Open containing folder" and "Copy path". -> Verified by Vitest test.
4. Clicking "Open containing folder" invokes `reveal_in_folder` with the file's `path`; clicking "Copy path" copies `path` to clipboard; pressing `Escape` or clicking outside closes the menu. -> Verified by Vitest test.
5. Rust `reveal_in_folder` rejects empty/non-existent paths cleanly. -> Verified by `cargo test` in CI (and Rust code inspection).
6. `npm run typecheck`, `npm test`, and `npm run build` pass.
