# Implementation Plan: Cross-Platform Markdown Viewer & Split-Pane Editor

**Source Spec:** [2026-11-29-markdown-viewer-app.md](../specs/2026-11-29-markdown-viewer-app.md)
**Quality Plan:** `.gearbox/runs/plan-markdown-viewer/quality-plan.json` (`29f4abec838a5e4dcff49162f4890f197017b5e0fae29bebb4def20cdfebe1ca`)

## Architecture Summary
A Tauri v2 desktop application (Rust backend + TypeScript/React + CodeMirror 6 frontend) targeting Windows (WebView2, NSIS `setup.exe`) and Linux (WebKitGTK, `.AppImage` & `.deb`). Files open in Reader mode by default with Light/Dark/System CSS token themes, GFM + KaTeX + Mermaid rendering, sanitized HTML output, an Outline sidebar, `Ctrl+F` search, a toggleable Split-Pane editor (`Ctrl+E`), file-watcher Live Reload with dirty-buffer conflict protection, persistent settings, and HTML/PDF export.

## Global Constraints
- **Platform parity:** Must work on Windows 10/11 (WebView2) and Linux X11/Wayland (WebKitGTK) without OS-specific UI regressions.
- **Security:** All rendered Markdown HTML must pass through strict sanitization (`rehype-sanitize` / DOMPurify) blocking `<script>`, inline `on*` handlers, and `javascript:` URIs. External links only open `http:`, `https:`, and `mailto:` in the system browser.
- **Data safety:** Dirty tabs prompt before closing/exiting; external disk changes never silently overwrite unsaved editor buffers.
- **Environment note:** Node `v24.19.0` and npm `12.2.0` are installed locally; `cargo`/`rustc` are not currently on PATH on this host (CI `windows-latest` and `ubuntu-22.04` runners build/test Rust and bundle installers).
- **Model policy:** `gemini-heavy` (`gemini-4-neon-medium` for builders/reviewers, `gemini-4-neon-high` for `web-design` director, `effort: medium`).

## Review Focus
1. **XSS via crafted Markdown/HTML:** Malicious `<img onerror=...>`, `<script>`, or `[click](javascript:alert(1))` in `.md` files must be stripped/neutralized by `src/markdown/sanitize.ts` (covered by `renderer.test.ts`).
2. **Relative image path traversal:** `![](../../etc/passwd)` or broken relative paths must resolve safely via Tauri asset protocol within allowed file scope without crashing WebView2/WebKitGTK (covered by `renderer.test.ts` + Tauri FS scope).
3. **Live Reload clobbering unsaved edits:** External disk modification while a tab is dirty must trigger `ConflictBanner` instead of replacing editor state (covered by `liveReload.test.ts`).
4. **WebKitGTK vs WebView2 print/PDF & theme quirks:** PDF export and Mermaid SVG re-rendering on Light↔Dark toggle must re-theme cleanly without stale SVG styles (covered by `print.css` + `mermaid.ts`).

## Dependency-Graph Work Units

### `T1`: Tauri v2 Scaffold, MIT License & FS/CLI Bridge
- **Outcome / Spec slice:** §2 Technology & Packaging, §3.1 File Opening (CLI arg, File Picker, Recent Files, Settings storage).
- **Dependencies:** None (`ready_when`: immediate).
- **Owned paths:** `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `LICENSE`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `src-tauri/src/main.rs`, `src-tauri/src/lib.rs`, `src-tauri/src/commands.rs`, `src-tauri/capabilities/default.json`.
- **Interfaces produced:** Tauri IPC commands `read_markdown_file(path) -> FilePayload`, `write_markdown_file(path, content) -> ()`, `get_initial_files() -> Vec<String>`, `open_external_url(url) -> Result<(), String>` (validates `http`/`https`/`mailto`).
- **Required capabilities:** `[]`
- **Verification:** `npm run typecheck` and `npm test` (Vitest harness green); `cargo check` when Rust toolchain is available.

### `T2`: Markdown Pipeline, Sanitization, KaTeX, Mermaid & Light/Dark Themes
- **Outcome / Spec slice:** §3.3 Markdown Rendering & Rich Blocks, §3.5 Light/Dark Themes, §4 Security Invariants.
- **Dependencies:** `T1` (`ready_when`: `T1` completed).
- **Owned paths:** `src/markdown/renderer.ts`, `src/markdown/sanitize.ts`, `src/markdown/headings.ts`, `src/markdown/mermaid.ts`, `src/styles/themes.css`, `src/styles/markdown.css`, `src/markdown/__tests__/renderer.test.ts`.
- **Interfaces produced:** `renderMarkdown(source, { baseDir, theme }) -> { html, headings, mermaidBlocks }`, CSS custom properties under `[data-theme="light"]` and `[data-theme="dark"]`.
- **Required capabilities:** `[]`
- **Verification:** `npm test -- src/markdown/__tests__/renderer.test.ts` (asserts GFM tables/tasklists/callouts, XSS stripping, heading extraction, KaTeX markup).

### `T3`: Multi-Tab Shell, Reader Mode, Outline Sidebar & Search
- **Outcome / Spec slice:** §3.1 Tabs/Drag&Drop/Recent Files, §3.2 Reader Mode (default), §3.4 Outline Sidebar & `Ctrl+F` Search.
- **Dependencies:** `T1`, `T2` (`ready_when`: `T1` and `T2` completed).
- **Specialist `task_kind`:** `web-design` (route: `gemini` / `gemini-4-neon-medium`, effort `medium`; director: `gemini-4-neon-high`).
- **Owned paths:** `src/App.tsx`, `src/state/tabs.ts`, `src/components/TabBar.tsx`, `src/components/ReaderView.tsx`, `src/components/OutlineSidebar.tsx`, `src/components/SearchBar.tsx`, `src/components/Toolbar.tsx`, `src/state/__tests__/tabs.test.ts`.
- **Interfaces consumed/produced:** Consumes `T1` IPC + `T2` `renderMarkdown`; exposes `useTabsStore` (`openFile`, `closeTab`, `markDirty`, `setActiveTab`).
- **Required capabilities:** `[]`
- **Verification:** `npm test -- src/state/__tests__/tabs.test.ts` (tab dedupe, dirty close guard, recent files cap, search match navigation).

### `T4`: Split-Pane CodeMirror 6 Editor & Live Reload Conflict Guard
- **Outcome / Spec slice:** §3.2 Split-Pane Mode (`Ctrl+E`, Save/Save As), §3.4 Live Reload with conflict protection.
- **Dependencies:** `T1`, `T3` (`ready_when`: `T1` and `T3` completed).
- **Owned paths:** `src-tauri/src/watcher.rs`, `src/components/SplitEditor.tsx`, `src/components/ConflictBanner.tsx`, `src/state/liveReload.ts`, `src/state/__tests__/liveReload.test.ts`.
- **Interfaces produced:** Tauri event `file-changed` (`{ path, contentHash }`); `resolveExternalChange(tabState, diskContent)` returning `AUTO_RELOAD | SHOW_CONFLICT`.
- **Required capabilities:** `[]`
- **Verification:** `npm test -- src/state/__tests__/liveReload.test.ts` (asserts clean tab auto-reloads; dirty tab triggers `SHOW_CONFLICT` without overwriting).

### `T5`: Settings Panel & Persistent Preferences
- **Outcome / Spec slice:** §3.5 Appearance, Behavior, and Editor Settings persisted across restarts.
- **Dependencies:** `T2`, `T3` (`ready_when`: `T2` and `T3` completed).
- **Owned paths:** `src/state/settings.ts`, `src/components/SettingsModal.tsx`, `src/state/__tests__/settings.test.ts`.
- **Interfaces produced:** `AppSettings` schema (`theme`, `fontFamily`, `fontSize`, `lineHeight`, `maxWidth`, `zoom`, `liveReload`, `defaultMode`, `restoreTabs`, `openExternalLinks`, `lineNumbers`, `wordWrap`, `tabSize`, `autoSave`).
- **Required capabilities:** `[]`
- **Verification:** `npm test -- src/state/__tests__/settings.test.ts` (defaults, bounds clamping, serialization round-trip).

### `T6`: Standalone HTML & PDF Export
- **Outcome / Spec slice:** §3.6 Export HTML (self-contained with active theme) & Export PDF.
- **Dependencies:** `T2`, `T3` (`ready_when`: `T2` and `T3` completed).
- **Owned paths:** `src/export/htmlExport.ts`, `src/styles/print.css`, `src/export/__tests__/htmlExport.test.ts`.
- **Interfaces produced:** `buildStandaloneHtml({ title, bodyHtml, themeCss, theme }) -> string`, print-ready `@media print` rules.
- **Required capabilities:** `[]`
- **Verification:** `npm test -- src/export/__tests__/htmlExport.test.ts` (verifies standalone HTML structure, embedded theme CSS, sanitized content).

### `T7`: One-Click Installers (`setup.exe`, `.AppImage`, `.deb`) & GitHub Actions CI/CD
- **Outcome / Spec slice:** §2 Windows NSIS `setup.exe` & Linux `.AppImage`/`.deb` with file associations + CI/Release workflows.
- **Dependencies:** `T1`, `T4`, `T5`, `T6` (`ready_when`: all prior tasks completed).
- **Owned paths:** `src-tauri/icons/`, `src-tauri/linux/markdown-viewer.desktop`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `README.md`.
- **Required capabilities:** `[]`
- **Verification:** Valid YAML & Tauri bundle config; CI matrix (`windows-latest`, `ubuntu-22.04`) runs tests and builds installers.

## Provisional Quality Topology
- **Profile:** `standard` (representative material states).
- **Required Gates:**
  - `A11Y_GATE` (`probe_group: experience`, evidence: `accessibility`, `interaction`) — triggered by `user_ui`.
  - `DESIGN_SYSTEM_GATE` (`probe_group: repository`) — triggered by `shared_design_system` (`src/styles/themes.css`).
- **Shared Probe Groups:** `experience` (`A11Y_GATE`), `repository` (`DESIGN_SYSTEM_GATE`).

## Initial ready frontier
- `T1` (no upstream dependencies). Once `T1` completes, `T2` unlocks; once `T2` completes, `T3` unlocks; once `T3` completes, `T4`, `T5`, and `T6` run in parallel.

## Verification Matrix
| Req ID | Spec Requirement | Owning Task | Verification / Gate |
| :--- | :--- | :--- | :--- |
| `REQ-01` | Open `.md` via picker, DnD, CLI, OS assoc, multi-tab, recent files | `T1`, `T3` | `tabs.test.ts` + IPC contract |
| `REQ-02` | Light, Dark, System themes + code & Mermaid sync | `T2`, `T3`, `T5` | `renderer.test.ts` + `DESIGN_SYSTEM_GATE` |
| `REQ-03` | Full GFM, syntax highlight + Copy, KaTeX, Mermaid, local images | `T2` | `renderer.test.ts` |
| `REQ-04` | Reader default + Split-Pane editor (`Ctrl+E`) + Save | `T3`, `T4` | `tabs.test.ts` + `A11Y_GATE` |
| `REQ-05` | Outline/TOC sidebar + `Ctrl+F` search | `T3` | `tabs.test.ts` + `A11Y_GATE` |
| `REQ-06` | Live Reload with dirty-buffer conflict guard | `T4` | `liveReload.test.ts` |
| `REQ-07` | Persistent Settings (appearance, behavior, editor) | `T5` | `settings.test.ts` |
| `REQ-08` | Export standalone HTML & PDF | `T6` | `htmlExport.test.ts` |
| `REQ-09` | XSS sanitization & safe external link schemes | `T1`, `T2`, `T3` | `renderer.test.ts` + `commands.rs` |
| `REQ-10` | One-click Windows `setup.exe` & Linux `.AppImage`/`.deb` | `T7` | CI workflow + `tauri.conf.json` |
