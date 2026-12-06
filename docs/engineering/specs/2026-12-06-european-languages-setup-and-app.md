# Spec: European Languages Support (Windows Setup + Markdown Viewer)

- **Date**: 2026-12-06
- **Route**: Bounded
- **Status**: Accepted
- **Tracker**: https://github.com/GalactL/Markdown-Viewer/issues/26

## Problem & Desired Outcome

`Markdown Viewer` and its modern Windows WebView2 installer (`src-tauri/installer-gui`) currently support only English (`en`) and French (`fr`).

**Desired outcome**: Add full, idiomatic support for **Deutsch (`de`)**, **Español (`es`)**, **Polski (`pl`)**, **Italiano (`it`)**, **Português (`pt`)**, and **Nederlands (`nl`)** (alongside `en` and `fr`) across both the Windows installer/uninstaller and the Markdown Viewer application, with first-launch language handoff from setup to app.

## Scope

### In Scope
- **Supported languages (8 European languages)**: `en`, `fr`, `de`, `es`, `pl`, `it`, `pt`, `nl`.
- **Linguistic quality**: Every translation must use natural, idiomatic software/UI phrasing in its target language—never literal word-for-word calques—while keeping widely understood tech terms in local usage when appropriate (e.g. *Split*, *Markdown*, *Checklist*, *Inline* where natural, and checking each language so no unintended English remnants remain).
- **Windows Setup (`src-tauri/installer-gui/src/main.rs`)**:
  - Populate the Page 1 `<select>` dropdown (`English` default) with all 8 languages (`English`, `Français`, `Deutsch`, `Español`, `Polski`, `Italiano`, `Português`, `Nederlands`).
  - Translate all installer and uninstaller strings dynamically when selected, and persist the chosen code (`en|fr|de|es|pl|it|pt|nl`) in `--response-file` / `install-language.txt`.
- **Backend Language Handoff (`src-tauri/src/commands.rs`)**:
  - Update `parse_installed_language` / `get_installed_language` to accept all 8 language codes.
- **Frontend i18n & Settings (`src/i18n/translations.ts`, `src/state/settings.ts`, `src/components/SettingsModal.tsx`, `src/App.tsx`)**:
  - Extend `LanguagePreference` and `ResolvedLanguage` with `"de" | "es" | "pl" | "it" | "pt" | "nl"`.
  - Update `resolveLanguage` to map browser/OS locale prefixes (`de*`, `es*`, `pl*`, `it*`, `pt*`, `nl*`, `fr*`) cleanly.
  - Add complete `Translations` objects for `de`, `es`, `pl`, `it`, `pt`, `nl`, and expose all 8 languages in `SettingsModal`.
- **Tests**: Update `src/i18n.test.ts`, `src/state/__tests__/settings.test.ts`, `src/startup.test.ts`, and `src-tauri/src/commands.rs` unit tests.

### Out of Scope
- CJK/ideogram scripts (Chinese, Japanese, Korean), Arabic, or Indic languages.
- Changing the installer UI layout or WiX `.msi` UI.

## Acceptance Scenarios
1. **Setup dropdown**: Selecting any of the 8 languages in `installer-gui` immediately translates all 3 setup pages and the uninstaller cleanly.
2. **First-launch handoff**: Installing with e.g. `de` or `pl` starts `Markdown Viewer` in that language on first launch (without overriding an explicit user preference already saved in `localStorage`).
3. **App settings**: `SettingsModal` allows switching between `System` and all 8 languages, and `resolveLanguage` resolves OS locales for all 8 languages.
4. **Idiomatic review**: No awkward literal calques or leftover English strings in general UI labels across all 8 languages.

## Verification
- `npm run typecheck`, `npm test`, `npm run build`
- `cargo test --manifest-path src-tauri/Cargo.toml`
- `cargo build --release --manifest-path src-tauri/installer-gui/Cargo.toml`
