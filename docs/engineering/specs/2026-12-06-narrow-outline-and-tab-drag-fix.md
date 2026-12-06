# Spec: Narrow-Window Outline Auto-Collapse & Reliable Tab Drag Reordering

- **Date**: 2026-12-06
- **Route**: Bounded
- **Status**: Accepted
- **Tracker**: https://github.com/GalactL/Markdown-Viewer/issues/23

## Problem & Desired Outcome

1. **Narrow-window Outline overlap**: When resizing the window below `768px`, `.outline-sidebar` in `src/styles/app.css` switches to `position: absolute; left: 0; z-index: 15;` while `isOutlineOpen` remains `true`, hiding the `.md` document text underneath the Plan sidebar.
   - **Desired outcome**: When the window narrows to `<= 768px`, the Outline sidebar automatically collapses so the `.md` text remains fully visible. If the user manually reopens the Plan while `<= 768px`, it opens as an overlay on top of the text.
2. **Tab drag-and-drop reordering broken in Tauri WebView2**: HTML5 `draggable` / `onDragStart` / `onDrop` in `src/components/TabBar.tsx` is intercepted/blocked by Tauri's native WebView2 drag-and-drop (`onDragDropEvent`).
   - **Desired outcome**: Users can reliably reorder tabs by holding primary mouse/pointer click and dragging left/right, including triggering the `500ms` auto-scroll when holding over the left/right scroll arrows.

## Scope

### In Scope
- **`src/App.tsx`**: Listen to viewport width (`window.matchMedia("(max-width: 768px)")` / `resize`): when transitioning from wide (`> 768px`) to narrow (`<= 768px`), automatically set `isOutlineOpen(false)` so the `.md` text is not covered. Manual toggle via Toolbar / `Ctrl+Shift+O` while `<= 768px` still opens `.outline-sidebar` (which uses the existing `position: absolute` overlay CSS).
- **`src/components/TabBar.tsx` & `src/styles/app.css`**:
  - Replace HTML5 `draggable` DnD with Pointer Events (`onPointerDown` on `.tab-item`, `window` `pointermove` / `pointerup` / `pointercancel`) with a `>= 5px` drag threshold, ignoring `.tab-close-btn` and non-primary buttons.
  - Determine hovered target tab and left/right `.tab-scroll-btn` via bounding rects during `pointermove`, preserving `.is-dragging`, `.is-drop-target`, `onReorderTab(fromId, toId)`, and the `500ms` hover-on-arrow scroll timer (repeating every `250ms`).
- **`src/i18n/translations.ts`**: Refine FR & EN UI copy for naturalness (e.g. FR `Lecture` / `Éditeur` / `Split`, EN `Reader` / `Visual` / `Split`, `Ouvrir le dossier`, `Code inline`, `Checklist`, `Actualisation auto`, clearer settings hints).
- **Tests (`src/tabBar.test.tsx`, `src/startup.test.ts`, `src/i18n.test.ts`, `src/richEditor.test.tsx`, `src/contextMenu.test.tsx`)**:
  - Verify auto-collapse on narrowing `<= 768px` and manual reopen overlay state.
  - Verify pointer-based tab drag reordering, threshold (click doesn't reorder), and `500ms` hover-on-arrow scroll.

### Out of Scope
- Changing desktop (`> 768px`) Outline sidebar layout or width persistence.
- Changing Tauri native file drop (`onDragDropEvent`).

## Acceptance Scenarios
1. **Narrowing window**: With Outline open at `1200px`, resizing to `600px` automatically closes Outline so `.md` text is unobstructed; clicking the Plan button reopens it as an overlay.
2. **Tab drag reordering**: Pressing and dragging tab A over tab C (`>= 5px` move) and releasing reorders tab A to tab C's position; a simple click (`< 5px` move) selects tab A without reordering.
3. **Arrow hover during drag**: Holding a dragged tab over `.tab-scroll-btn-right` (or `-left`) for `500ms` scrolls the tab list.

## Verification
- `npm run typecheck`
- `npm test`
- `npm run build`
