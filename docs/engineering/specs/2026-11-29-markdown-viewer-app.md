# Spec: Cross-Platform Markdown Viewer & Split-Pane Editor

**Status:** Accepted
**Date:** 2026-11-29
**Target Platforms:** Windows (10/11) & Linux (X11/Wayland)

## 1. Outcome
Provide a fast, lightweight, open-source desktop application for Windows and Linux that opens `.md` files and renders them cleanly in **Light** and **Dark** themes, with a reading-first interface, a toggleable Split-Pane editor, rich Markdown extensions, customizable settings, and one-click installers (`setup.exe` on Windows; `.AppImage` / `.deb` on Linux).

## 2. Technology & Packaging Contract
- **Framework:** Tauri v2 (Rust backend + TypeScript/HTML/CSS frontend + CodeMirror 6 editor).
- **Installers & Distribution:**
  - **Windows:** One-click NSIS installer (`setup.exe`, plus `.msi` optional) with `.md` / `.markdown` file association ("Open with" / double-click).
  - **Linux:** `.AppImage` (portable one-click executable) and `.deb` package with `.desktop` entry and MIME association for `text/markdown`.
  - **CI/CD:** GitHub Actions release workflow building Windows and Linux artifacts on tag/release.
- **License (Assumed):** MIT (`LICENSE` file at repo root; reversible before first release).

## 3. Scope

### In Scope (v1)
1. **File Opening & Tab Management**
   - Open `.md` / `.markdown` files via File Picker (`Ctrl+O`), Drag & Drop, CLI argument, or OS file association.
   - Multi-tab bar with unsaved-changes indicator (`•`), close confirmation when dirty, and Recent Files list.
   - Option to restore previously open tabs on startup.
2. **Modes: Reader (Default) & Split-Pane Editor**
   - Files open in **Reader mode** by default (clean, distraction-free rendered view).
   - Toggleable **Split-Pane mode** (`Ctrl+E` or toolbar button) with CodeMirror 6 on the left and synchronized live preview on the right.
   - Save (`Ctrl+S`), Save As (`Ctrl+Shift+S`), and optional Auto-Save.
3. **Markdown Rendering & Rich Blocks**
   - Full **GitHub Flavored Markdown (GFM)**: tables, task lists (read-only checkboxes in viewer, editable in source), strikethrough, autolinks, footnotes, and GitHub-style alerts/callouts (`[!NOTE]`, `[!WARNING]`, etc.).
   - **Syntax-highlighted code blocks** with language badge and one-click **Copy** button.
   - **Math:** KaTeX inline (`$...$`) and block (`$$...$$`) rendering.
   - **Diagrams:** Mermaid diagram rendering, automatically themed to match Light/Dark mode.
   - **Local Images:** Resolve relative image paths (`./assets/img.png`) relative to the active `.md` file's directory.
4. **Navigation, Search & Live Reload**
   - **Outline / Table of Contents sidebar:** Auto-generated from `H1`–`H6` headings; clicking scrolls smoothly to the section; collapsible (`Ctrl+Shift+O`).
   - **In-document search** (`Ctrl+F`) with match count and next/previous navigation.
   - **Live Reload:** File watcher on open tabs. When a file changes externally on disk:
     - If the tab has no unsaved edits, reload automatically and preserve scroll position.
     - If the tab has unsaved edits, show a non-destructive conflict banner (*Reload from disk* / *Keep my edits*) rather than overwriting.
5. **Theming & Settings Panel**
   - **Themes:** Light theme, Dark theme, and Follow OS (`System`), switchable in one click from the toolbar and persisted in settings. Code highlighting and Mermaid diagrams adapt to the active theme.
   - **Appearance Settings:** Font family (Sans / Serif / Mono), base font size, line height, reading max-width (`720px` / `900px` / `Full`), and zoom (`Ctrl+` / `Ctrl-` / `Ctrl+0`).
   - **Behavior Settings:** Live Reload toggle, Default view mode (`Reader` / `Split-Pane`), Restore tabs on launch, Open external links in system browser.
   - **Editor Settings:** Line numbers, word wrap, tab size (2 or 4 spaces), auto-save toggle.
6. **Export**
   - **Export HTML:** Self-contained `.html` file embedding the active Light or Dark theme styles.
   - **Export PDF:** Print-ready PDF export preserving typography, code blocks, KaTeX, and Mermaid diagrams.

### Out of Scope (v1)
- Cloud sync, user accounts, or collaborative real-time editing.
- Plugin/extension marketplace or Obsidian-style graph view.
- WYSIWYG inline-only editing (source + preview split-pane is used instead).

## 4. Security & Data-Safety Invariants
- **HTML Sanitization:** All rendered Markdown HTML must be sanitized (e.g., DOMPurify / `rehype-sanitize`) to block `<script>`, inline event handlers (`onload`, `onerror`), and `javascript:` URIs from untrusted `.md` files.
- **Safe External Links:** Only `http:`, `https:`, and `mailto:` links may open in the system browser; anchor links (`#heading`) scroll in-document.
- **No Silent Data Loss:** Dirty tabs must prompt before closing or exiting, and external disk changes must never silently overwrite unsaved editor buffers.

## 5. Acceptance Scenarios
1. **Open & Theme Switch:** Launching the app with `README.md` (CLI or file picker) renders headings, GFM tables, code blocks, KaTeX, and Mermaid in Reader mode; toggling Light ↔ Dark immediately updates UI, document, code blocks, and Mermaid theme.
2. **Live Reload & Conflict Guard:** Editing an open unmodified `.md` file externally refreshes the view automatically. Modifying a tab in Split-Pane without saving and then changing the file externally displays the conflict banner without losing in-app edits.
3. **Settings Persistence:** Changing font size, max-width, and theme in Settings persists across app restarts.
4. **Export:** Exporting a document containing code, math, and a Mermaid diagram produces a valid standalone `.html` file and a readable `.pdf`.
5. **One-Click Installers:** CI/build produces a working Windows `setup.exe` (NSIS) and Linux `.AppImage` / `.deb`.
