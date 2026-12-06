# Spec: Reskinned & Streamlined Windows Installer / Uninstaller

- **Date**: 2026-12-05
- **Route**: Bounded
- **Status**: Accepted
- **Tracker**: https://github.com/GalactL/Markdown-Viewer/issues/17

## Problem & Desired Outcome

`Markdown Viewer` currently uses Tauri v2's default NSIS (`*-setup.exe`) and WiX (`*.msi`) installer templates (`src-tauri/tauri.conf.json`, `.github/workflows/release.yml`), resulting in a plain standard Windows wizard with multiple *Next > Next* steps.

**Desired outcome**:
- **NSIS (`*-setup.exe` and uninstaller)**: Use a custom `.nsi` template (`bundle.windows.nsis.template`) featuring a modern dark theme consistent with Markdown Viewer (app icon/logo, clean styling) and a streamlined 2-page install flow (Page 1: Current user / All users; Page 2: Install path -> Install, skipping unnecessary Welcome/Components pages) plus a streamlined dark-themed uninstaller.
- **MSI (`*.msi`, WiX)**: Keep `--bundles nsis,msi` in `.github/workflows/release.yml`, using a minimal WiX UI (e.g., `WixUI_Minimal` or custom `.wxs` without multi-step *Next > Next* dialogs).
- **100% Silent Install / Uninstall**: Verify that both NSIS (`/S`) and MSI (`msiexec /i ... /qn`) complete 100% silently with zero interactive prompts.
- **Documentation**: Document Windows installer/uninstaller CLI and silent installation arguments in `README.md`.

## Scope

### In Scope
- Custom NSIS template (`.nsi`) in `src-tauri/` referenced by `src-tauri/tauri.conf.json` (`bundle.windows.nsis.template`), styling both installer and uninstaller with a modern dark Markdown Viewer theme and streamlined 1-screen UX.
- Minimal WiX `.wxs` / MSI UI configuration in `src-tauri/tauri.conf.json` (`bundle.windows.wix`) so `*.msi` avoids multi-step *Next > Next* dialogs.
- Preserving `installMode: "both"`, WebView2 `downloadBootstrapper`, `.md`/`.markdown` file associations, and `createUpdaterArtifacts: true`.
- Verifying 100% silent install/uninstall behavior for NSIS (`/S`) and MSI (`/qn`).
- Updating `README.md` with supported Windows installer/uninstaller arguments (silent mode, install directory, per-user/per-machine where applicable).

### Out of Scope
- Linux (`AppImage`, `deb`) packaging changes.
- Rewriting the in-app Tauri updater (`src/state/updater.ts`).

## Constraints & Invariants
- Custom `.nsi` and `.wxs` templates must remain compatible with Tauri v2 bundler variables/macros and `tauri-apps/tauri-action@v0` on `windows-latest`.
- Silent installation (`setup.exe /S` and `msiexec /i <file>.msi /qn`) must never block on custom UI pages, message boxes, or WebView2 prompts when run silently.
- Updater artifacts (`*.nsis.zip` / `latest.json` signatures) must continue to build cleanly.

## Acceptance Scenarios
1. **NSIS interactive install & uninstall**: Running `*-setup.exe` displays the dark-themed Markdown Viewer installer with a streamlined single-screen install flow (no *Next > Next*), installs the app + `.md`/`.markdown` associations, and the uninstaller uses the matching dark theme.
2. **MSI interactive install**: Running `*.msi` uses a minimal UI without multi-step *Next > Next* dialogs.
3. **100% silent install & uninstall**:
   - `*-setup.exe /S` installs (and `uninstall.exe /S` uninstalls) without any UI or prompt.
   - `msiexec /i <file>.msi /qn` installs (and `/x ... /qn` uninstalls) without any UI or prompt.
4. **README documentation**: `README.md` clearly lists the available Windows installer arguments for NSIS and MSI.

## Verification
- Tauri Windows bundle build (`cargo tauri build --bundles nsis,msi` or CI dry/local check if NSIS/WiX tools are available on this Windows host).
- Silent install/uninstall verification (or NSIS/WiX template + `IfSilent` guard verification if elevation/install isn't run in sandbox).
- `README.md` review for accuracy against actual NSIS/MSI flags.
