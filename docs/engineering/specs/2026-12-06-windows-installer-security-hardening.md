# Spec: Windows Installer Security Hardening

- **Date**: 2026-12-06
- **Route**: Bounded
- **Status**: Accepted
- **Tracker**: https://github.com/GalactL/Markdown-Viewer/issues/20

## Problem & Desired Outcome

Following the custom Windows NSIS/WiX installer work (PR #19 / Issue #17), the Windows installer (`*-setup.exe`, `uninstall.exe`, `*.msi`) and release pipeline need defense-in-depth hardening against binary tampering, DLL hijacking, TOCTOU temp-directory attacks, unquoted paths / shell injection, and outdated installer tooling.

## Scope

### In Scope
1. **File Integrity & External Downloads**:
   - Add optional Authenticode code signing (`signtool.exe` when `WINDOWS_CERTIFICATE` / `WINDOWS_CERTIFICATE_PASSWORD` secrets are configured) and always generate & attach `SHA256SUMS.txt` in `.github/workflows/release.yml`.
   - Keep `webviewInstallMode: "downloadBootstrapper"` in `src-tauri/tauri.conf.json`, and in `src-tauri/windows/installer.nsi` verify HTTPS + Microsoft Authenticode signature (`WinVerifyTrust`) on any downloaded WebView2 bootstrapper before executing it.
2. **DLL Hijacking Prevention**:
   - In `src-tauri/windows/installer.nsi` (`.onInit` and `un.onInit`), invoke `SetDefaultDllDirectories(LOAD_LIBRARY_SEARCH_SYSTEM32)` (`0x00000800`) safely (checking API availability so older Windows builds do not fail).
   - Audit and ensure all `System::Call` / `LoadLibrary` / plugin calls use explicit system/verified paths rather than searching the current working directory (e.g., `Downloads`).
3. **Secure Temporary Files (Anti-TOCTOU)**:
   - Ensure temporary files/sub-installers (such as the WebView2 bootstrapper) are placed in a dedicated per-run subfolder with restricted ACLs (Administrators / SYSTEM / current user only, never directly in `%TEMP%` root) and systematically deleted on success, cancellation, or error.
4. **Safe Paths & System Calls**:
   - Audit all registry, uninstall, shortcut, and file-association entries in `installer.nsi` and `main.wxs` so every executable path is double-quoted (`"$INSTDIR\markdown-viewer.exe"`).
   - Validate `$INSTDIR` against unsafe/invalid paths and avoid `cmd.exe /c` / shell invocations (use native NSIS instructions / `CreateProcess` / Win32 APIs).
5. **Up-to-Date Installer Frameworks**:
   - Verify/enforce up-to-date NSIS (3.10+) and WiX Toolset versions in `.github/workflows/release.yml` on `windows-latest`.

### Out of Scope
- Purchasing or provisioning an EV/OV code-signing certificate or Azure Trusted Signing account.
- Linux packaging (`AppImage`, `deb`).

## Constraints & Invariants
- Must preserve PR #19's dark-themed 2-page NSIS flow, dark uninstaller, `WixUI_Minimal` MSI, and 100% silent `/S` & `/qn` installation/uninstallation.
- Build in `.github/workflows/release.yml` must succeed even when optional Authenticode secrets are not set.

## Acceptance Scenarios
1. **DLL search hardening**: `installer.nsi` calls `SetDefaultDllDirectories(0x00000800)` in `.onInit` and `un.onInit`, and no unguarded relative `LoadLibrary` / `cmd.exe /c` calls exist.
2. **WebView2 download verification & temp isolation**: Downloaded WebView2 bootstrapper uses HTTPS, is stored in a dedicated ACL-restricted temp subdirectory, is verified via `WinVerifyTrust` before execution, and is cleaned up afterward.
3. **Quoted paths**: All registry/uninstall/file-association executable paths in `installer.nsi` and `main.wxs` are double-quoted.
4. **CI integrity artifacts**: `.github/workflows/release.yml` produces `SHA256SUMS.txt` and supports optional `signtool.exe` signing when secrets are configured.
5. **Silent install preserved**: `*-setup.exe /S` and `uninstall.exe /S` continue to exit `0` with no prompts.

## Verification
- `npm run tauri build -- --bundles nsis,msi` succeeds cleanly.
- Silent NSIS install/uninstall (`/S`) verified with exit code `0`.
- Security checklist audit of `src-tauri/windows/installer.nsi`, `src-tauri/windows/main.wxs`, and `.github/workflows/release.yml`.
