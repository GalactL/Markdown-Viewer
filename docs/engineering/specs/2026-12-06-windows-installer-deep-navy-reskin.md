# Spec: Modern WebView2 GUI Installer & Uninstaller (Deep-Navy)

- **Date**: 2026-12-06
- **Route**: Architectural (Option 2 — standalone `tao`+`wry` WebView2 GUI embedded in NSIS)
- **Status**: Accepted
- **Tracker**: https://github.com/GalactL/Markdown-Viewer/issues/25

## Problem & Desired Outcome

Pure NSIS `MUI2` cannot escape classic Win32 dialog chrome (`GroupBox`, `Nullsoft Install System` branding, standard Win32 buttons).

**Desired outcome**: Replace the interactive NSIS UI with a **modern HTML/CSS WebView2 GUI** (`installer-gui.exe` built with Rust `tao` + `wry`) embedded inside `*-setup.exe` and `uninstall.exe`, achieving pixel-perfect fidelity to the approved deep-navy mockup (`#0B1528` background, `#0F1F3A` header with Markdown Viewer icon, `#132647` rounded cards, `#38BDF8` Install CTA, `#EF4444` Uninstall CTA, Page 1 Local/Global -> Page 2 Install Path), while preserving:
- 100% silent `/S` install/uninstall (`IfSilent` skips GUI completely);
- Tauri updater `.nsis.zip` compatibility;
- Graceful fallback to deep-navy NSIS if WebView2 Runtime is not yet present on the target machine;
- All Issue #20 security hardening (DLL search path, ACL-restricted temp subdir, `WinVerifyTrust`, quoted paths, `$INSTDIR` validation).

## Scope

### In Scope
- **`src-tauri/installer-gui/`**: Lightweight Rust binary (`tao` + `wry` + `rfd` or Win32 `SHBrowseForFolder`/`IFileOpenDialog` + `dwmapi` dark titlebar) rendering the embedded HTML/CSS/JS deep-navy UI for `--mode install` (Page 1: Local/Global; Page 2: Path + Browse + Install) and `--mode uninstall` (Path summary + Uninstall). Communicates user choice (`install`/`cancel`, `scope`, `dir`) via a restricted temp response file / stdout.
- **`src-tauri/windows/installer.nsi`**:
  - In interactive mode (`IfSilent` false), hide `$HWNDPARENT`, extract `installer-gui.exe` into the ACL-restricted temp subdir, run it, apply chosen scope/dir (or abort on cancel), and clean up.
  - Fallback to deep-navy NSIS pages if `installer-gui.exe` exits with WebView2-unavailable code.
  - Embed `installer-gui.exe` in both `*-setup.exe` and `uninstall.exe` (installed alongside or extracted on uninstall).
- **`.github/workflows/release.yml`**: Build `src-tauri/installer-gui` (`release`) before `tauri-action` on `windows-latest`.
- **Visual & Functional Verification**:
  - Build `installer-gui.exe` and `Markdown Viewer_0.5.1_x64-setup.exe`.
  - Capture a real Windows screenshot of `*-setup.exe` launching the modern deep-navy GUI and verify it visually.
  - Verify `/S` silent install & uninstall (`exit 0`).

### Out of Scope
- WiX `*.msi` UI changes (`WixUI_Minimal` remains).
- Linux packaging.
