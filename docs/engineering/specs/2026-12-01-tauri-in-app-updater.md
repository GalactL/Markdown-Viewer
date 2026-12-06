# Spec: In-App Auto-Updater (`tauri-plugin-updater`)

- **Date**: 2026-12-01
- **Status**: Accepted
- **Route**: Architectural

## Outcome
Markdown Viewer checks for signed updates via Tauri's native updater (`tauri-plugin-updater`) silently at startup and on demand from Settings, offering a 1-click **"Update & Restart"** flow inside the app.

## In Scope
1. **Tauri Rust & Capabilities (`src-tauri/Cargo.toml`, `src-tauri/src/lib.rs`, `src-tauri/src/commands.rs`, `src-tauri/capabilities/default.json`, `src-tauri/tauri.conf.json`)**:
   - Add `tauri-plugin-updater` and `tauri-plugin-process` dependencies and register them in `src-tauri/src/lib.rs`.
   - Add a `is_self_updatable() -> bool` command in `src-tauri/src/commands.rs` (registered in `lib.rs`) returning `true` on Windows/macOS and on Linux only when `APPIMAGE` is set in the environment (`std::env::var_os("APPIMAGE").is_some()`), so `.deb` installs are detected cleanly.
   - Grant `"updater:default"` and `"process:allow-restart"` (or `"process:default"`) in `src-tauri/capabilities/default.json`.
   - Configure `bundle.createUpdaterArtifacts: true` and `plugins.updater.endpoints`: `["https://github.com/GalactL/Markdown-Viewer/releases/latest/download/latest.json"]` in `src-tauri/tauri.conf.json` (with `pubkey` field ready for the Minisign public key).
2. **Release Workflow (`.github/workflows/release.yml`)**:
   - Pass `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` from GitHub Secrets to `tauri-apps/tauri-action@v0` so signed `.sig` artifacts and `latest.json` are generated on `v*` tag releases.
3. **Settings (`src/state/settings.ts`, `src/components/SettingsModal.tsx`)**:
   - Add `checkUpdatesOnStartup: boolean` (default `true`) to `AppSettings` and `normalizeSettings`.
   - In `SettingsModal` (*Behavior* tab): add **"Check for updates on startup"** toggle switch and a **"Check for updates"** button showing inline status (`Checking…`, `Up to date`, `Update available: vX.Y.Z`, or error message).
4. **Update Service & UI (`src/state/updater.ts`, `src/components/UpdateBanner.tsx` or modal, `src/App.tsx`, `src/styles/app.css`)**:
   - Guard all updater calls with `isTauriRuntime()` so browser/test environments never fail.
   - Startup check runs once after mount (~2.5s delay) when `settings.checkUpdatesOnStartup` is `true`, failing silently on network/signing errors.
   - Ignore versions saved in `localStorage` under `"md-viewer:skipped-update-version"` during automatic startup checks (manual check still shows it).
   - When an update is available, render a non-blocking update prompt showing the target version and release notes (if present) with:
     - **Update & Restart** (when `is_self_updatable` is `true` — Windows, macOS, Linux `.AppImage`): downloads and installs (`update.downloadAndInstall()`), displays progress/installing state, and calls `relaunch()` from `@tauri-apps/plugin-process`.
     - **Download update** (when `is_self_updatable` is `false` — e.g., Linux `.deb` / non-AppImage): opens `https://github.com/GalactL/Markdown-Viewer/releases/latest` via `open_external_url`.
     - **Later**: dismisses for the current session.
     - **Skip this version**: persists version to `localStorage` and dismisses.

## Non-Goals
- Automatic silent restart without user confirmation.
- Custom self-hosted update server outside GitHub Releases (`latest.json`).

## Rollout / Human Prerequisite
- Before cutting a signed release, generate a Minisign keypair (`npx tauri signer generate`), add `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` to GitHub repository secrets, and set `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`.

## Acceptance Scenarios & Evidence
1. `normalizeSettings` preserves and defaults `checkUpdatesOnStartup: true`. -> Verified by Vitest (`settings.test.ts`).
2. Startup check respects `checkUpdatesOnStartup`, skips versions stored in `md-viewer:skipped-update-version`, and fails silently on error. -> Verified by Vitest (`updater.test.ts`).
3. Manual check in `SettingsModal` displays status (`Up to date`, `Update available`, or error) and triggers download/install + relaunch on **"Update & Restart"**. -> Verified by Vitest (`updater.test.ts` / `settingsModal.test.tsx`).
4. `npm run typecheck`, `npm test`, `npm run build` pass (and `cargo test` in CI).
