# Markdown Viewer

A fast, lightweight, cross-platform desktop Markdown viewer and editor built with **Tauri v2**, **React**, and **TypeScript**.

---

## Features

- **Light & Dark Themes** — Switch seamlessly between light and dark palettes, with theme-aware code blocks and diagrams.
- **GitHub Flavored Markdown (GFM)** — Full support for tables, task lists, strikethrough, autolinks, footnotes, and syntax-highlighted code blocks (`highlight.js`).
- **KaTeX Math Rendering** — Crisp inline (`$...$`) and display (`$$...$$`) LaTeX math equations.
- **Mermaid Diagrams** — Render flowcharts, sequence diagrams, Gantt charts, and more directly inside your documents.
- **Split-Pane Mode** — Edit Markdown side-by-side with a live synchronized preview powered by CodeMirror 6.
- **Live Reload** — Automatically refreshes the preview whenever the opened `.md` file is modified externally.
- **Document Outline** — Collapsible table-of-contents sidebar for fast heading navigation.
- **In-Document Search** — Quickly find and jump between matches in long documents.
- **Settings Panel** — Customize typography, theme, and editor/viewer preferences.
- **HTML & PDF Export** — Export clean standalone HTML files or print-ready PDFs.
- **Native File Associations** — Open `.md` and `.markdown` files directly from your OS file manager.

---

## One-Click Installation

Download the latest release from the [GitHub Releases](../../releases) page:

### Windows

- **NSIS Installer (`*-setup.exe`)** — Recommended dark-themed 2-step installer (install scope & directory) with automatic `.md` / `.markdown` file association.
- **MSI Package (`*.msi`)** — Minimal Windows Installer package (`WixUI_Minimal`) for enterprise or silent deployments.

#### Silent & CLI Installation (Windows)

**NSIS (`*-setup.exe` and `uninstall.exe`):**

```powershell
# Silent install for the current user to a custom directory (no shortcuts)
& ".\Markdown Viewer_0.5.1_x64-setup.exe" /S /CURRENTUSER /NS /D=C:\Apps\MarkdownViewer

# Silent install for all users (requires elevation)
& ".\Markdown Viewer_0.5.1_x64-setup.exe" /S /ALLUSERS

# Silent uninstall (add /DELETEAPPDATA to also remove user data & saved path)
& "$env:LOCALAPPDATA\Markdown Viewer\uninstall.exe" /S
```

Supported NSIS flags: `/S` (silent), `/P` (passive progress-only), `/CURRENTUSER` / `/ALLUSERS` (install scope), `/NS` (no shortcuts), `/R` (launch after silent/passive install), and `/D=<path>` (must be last, unquoted).

**MSI (`*.msi`, per-machine, requires elevation):**

```powershell
# Silent install (with optional custom INSTALLDIR)
msiexec /i "Markdown Viewer_0.5.1_x64_en-US.msi" /qn INSTALLDIR="C:\Program Files\Markdown Viewer"

# Unattended progress-only install
msiexec /i "Markdown Viewer_0.5.1_x64_en-US.msi" /passive

# Silent uninstall
msiexec /x "Markdown Viewer_0.5.1_x64_en-US.msi" /qn
```

### Linux

Download the package matching your CPU architecture (`amd64` / `arm64` for `.deb`, `x86_64` / `aarch64` for `.AppImage`):

- **AppImage (`*.AppImage`)** — Portable, zero-install executable:
  ```bash
  chmod +x Markdown-Viewer_*.AppImage
  ./Markdown-Viewer_*.AppImage
  ```
- **Debian / Ubuntu (`*.deb`)**:
  ```bash
  sudo apt install ./markdown-viewer_*.deb
  ```
  An XDG desktop entry (`src-tauri/linux/markdown-viewer.desktop`) is included for desktop launchers and `text/markdown` MIME associations.

---

## Keyboard Shortcuts

| Action | Windows / Linux |
| --- | --- |
| Open Markdown file | `Ctrl + O` |
| Save changes (Split-Pane) | `Ctrl + S` |
| Find in document | `Ctrl + F` |
| Toggle Split-Pane editor | `Ctrl + E` |
| Toggle Outline sidebar | `Ctrl + \` |
| Export / Print PDF | `Ctrl + P` |
| Open Settings | `Ctrl + ,` |

---

## Development

### Prerequisites

- **Node.js** 20+ and **npm**
- **Rust** stable toolchain (`rustup`)
- **Linux only (Debian/Ubuntu)**:
  ```bash
  sudo apt-get update
  sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf
  ```

### Setup & Run

```bash
# Install frontend dependencies
npm install

# Start the Tauri desktop app in development mode
npm run tauri dev
```

### Checks & Production Build

```bash
# Typecheck frontend
npm run typecheck

# Run frontend unit tests
npm test

# Run Rust tests
cargo test --manifest-path src-tauri/Cargo.toml

# Build production desktop installers
npm run tauri build
```

---

## License

Released under the [MIT License](LICENSE).
