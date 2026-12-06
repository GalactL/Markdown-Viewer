# Spec: Horizontal Zoom Scroll, FR/EN i18n, Ctrl+S Save All, Settings Tabs Overflow Fix

- **Date**: 2026-12-01
- **Status**: Accepted
- **Route**: Bounded

## Outcome
1. Zooming past viewport width enables horizontal scrolling without clipping content.
2. Users can switch the application UI language between English and French (defaulting to system language).
3. Pressing `Ctrl+S` saves all dirty tabs that already have a file on disk (and prompts Save As if the active dirty tab is untitled).
4. The Settings modal tab bar never displays an unwanted scrollbar.

## In Scope
1. **Conditional horizontal scroll on high zoom (`src/styles/app.css`)**:
   - Ensure `.reader-scroll-container` and `.rich-editor-scroll` use `overflow-x: auto` (never `scroll`) so a horizontal scrollbar appears **only** when the zoomed content actually overflows the container's visible width (e.g. at 200% zoom in fullscreen, if the content still fits within the viewport width, no horizontal scrollbar is shown).
   - Ensure `.markdown-body` / zoomed content preserves its scaled width without clipping left/right edges when it does overflow.
2. **French / English i18n (`src/i18n/translations.ts`, `src/state/settings.ts`, UI components)**:
   - Add `language: "system" | "en" | "fr"` (default `"system"`) to `AppSettings` and `normalizeSettings`.
   - Resolve `"system"` via `navigator.language` (`fr*` -> `"fr"`, otherwise `"en"`).
   - Add a `System` / `English` / `Français` segmented control in `SettingsModal`.
   - Translate UI strings across `Toolbar`, `SettingsModal`, `StatusBar`, `TabBar`, `SearchBar`, `OutlineSidebar`, `ConflictBanner`, `ContextMenu`, welcome screen, and `App.tsx` dialogs/status messages.
3. **`Ctrl+S` saves all dirty tabs (`src/App.tsx`, `src/components/Toolbar.tsx`)**:
   - On `Ctrl+S` (or toolbar Save click), save all dirty tabs with `path !== null` (`write_markdown_file` + `markSaved`).
   - If the active tab is dirty and `path === null`, prompt Save As for it; non-active untitled tabs remain dirty.
   - Enable the Save toolbar button whenever any tab is dirty (`tabs.some((t) => t.isDirty)`).
4. **Settings navbar scrollbar fix (`src/styles/app.css`)**:
   - Remove `overflow-x: auto` on `.settings-tabs` (use `overflow: visible` / `flex-wrap: wrap`) so `.settings-tab` `margin-bottom: -1px` does not trigger a scrollbar.
5. **App & `.md` icon fix (`src-tauri/icons/*`)**:
   - Fix the transparent-background icon generation where flood-fill leaked into the white document page (making it appear black/transparent). Ensure the document page in `32x32.png`, `128x128.png`, `128x128@2x.png`, `icon.png`, and `icon.ico` is **solid opaque white** with only the outer area outside the card border/shadow transparent.

## Non-Goals
- Additional languages beyond English and French.
- Translating Markdown document content itself.

## Acceptance Scenarios & Evidence
1. `normalizeSettings` defaults `language: "system"` and resolves `"fr"` / `"en"` from `navigator.language`. -> Verified by Vitest (`settings.test.ts` / `i18n.test.ts`).
2. Switching language to French updates UI labels (`Toolbar`, `SettingsModal`, `StatusBar`, etc.). -> Verified by Vitest.
3. `Ctrl+S` saves all dirty tabs with disk paths and handles active untitled tab via Save As. -> Verified by Vitest.
4. `.settings-tabs` has no `overflow-x: auto` scrollbar and `.reader-scroll-container` supports `overflow-x: auto`. -> Verified by CSS inspection & `npm run build`.
5. `npm run typecheck`, `npm test`, and `npm run build` pass.
