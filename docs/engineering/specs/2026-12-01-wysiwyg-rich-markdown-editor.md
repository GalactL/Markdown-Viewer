# Spec: Direct WYSIWYG Markdown Editing (`Rich` Mode) & Formatting Toolbar

- **Date**: 2026-12-01
- **Status**: Accepted
- **Route**: Architectural

## Outcome
Users can edit `.md` files directly in a rendered WYSIWYG mode (**Rich** mode) using a top formatting toolbar (Bold, Italic, Strikethrough, Headings, Lists, Checklist, Blockquote, Code, Link, Undo/Redo) without exposing raw `** **` syntax, while keeping **Reader** (read-only) and **Split** (raw Markdown + live preview) modes fully functional.

## Verified Current Behavior
- `TabMode` in `src/state/tabs.ts` is `"reader" | "split"`.
- `Toolbar.tsx` has a single toggle button switching between `reader` and `split`.
- `SplitEditor.tsx` uses CodeMirror 6 for raw Markdown editing alongside `ReaderView` preview.

## In Scope
1. **3-Mode Selector (`src/state/tabs.ts`, `src/components/Toolbar.tsx`, `src/App.tsx`)**:
   - Extend `TabMode` to `"reader" | "rich" | "split"`.
   - Replace the 2-state Reader/Split button in `Toolbar` with a 3-mode segmented control: **Reader** | **Rich** | **Split** (preserving `Ctrl+E` shortcut to cycle/toggle cleanly).
   - Keep `SettingsModal` `defaultMode` backwards-compatible (`"reader" | "split"`, optionally allowing `"rich"`).
2. **WYSIWYG Rich Editor (`src/components/RichEditor.tsx`, `src/styles/app.css`)**:
   - ProseMirror/TipTap-based (or equivalent robust Markdown-round-trip) WYSIWYG editor styled to match `.markdown-body` in both Light and Dark themes, respecting `settings.zoom`, `fontFamily`, `fontSize`, `lineHeight`, and `maxWidth`.
   - Top formatting bar with active-state indicators (`aria-pressed`) for:
     - **Bold** (`Ctrl+B`), **Italic** (`Ctrl+I`), **Strikethrough**
     - **H1**, **H2**, **H3**
     - **Bullet list**, **Ordered list**, **Checklist** (`- [ ]` / `- [x]`)
     - **Blockquote**, **Inline code**, **Code block**
     - **Link** (prompt/popover for URL), **Undo** (`Ctrl+Z`), **Redo** (`Ctrl+Y` / `Ctrl+Shift+Z`)
   - Changes serialize to standard GFM Markdown (`tab.content`) and call `onChange(markdown)`, marking the tab dirty (`isDirty: true`) and working seamlessly with `Ctrl+S` and mode switching (`Rich` ↔ `Split` ↔ `Reader`).
   - Switching tabs or external live-reload updates the `RichEditor` content cleanly without losing cursor/state on unrelated renders.
3. **Tests & Verification**:
   - Unit/component tests verifying 3-mode switching (`Reader` / `Rich` / `Split`), formatting toolbar actions, and Markdown round-trip (`**bold**`, `*italic*`, headings, lists, checklists, links, code).
   - `npm run typecheck`, `npm test`, and `npm run build` pass.

## Non-Goals
- Removing or breaking raw Markdown `Split` mode.
- Real-time collaborative editing.
- Custom HTML/arbitrary CSS injection in WYSIWYG mode (standard Markdown/GFM only).

## Acceptance Scenarios & Evidence
1. User can switch any open tab between `Reader`, `Rich`, and `Split` from the Toolbar. -> Verified by Vitest.
2. In `Rich` mode, text renders formatted without `** **` markers, and clicking Bold/Italic/H1-H3/Lists/Checklist/Quote/Code/Link/Undo/Redo updates both the visual document and the underlying Markdown `tab.content`. -> Verified by Vitest.
3. Switching from `Rich` to `Split` shows the equivalent valid Markdown source, and `Ctrl+S` saves it to disk. -> Verified by Vitest.
4. `npm run typecheck`, `npm test`, and `npm run build` pass.
