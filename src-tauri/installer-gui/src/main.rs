#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Deserialize;
use std::env;
use std::fs;
use std::path::PathBuf;
use std::process;
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tao::dpi::{LogicalPosition, LogicalSize};
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder};
use tao::window::WindowBuilder;
use wry::{WebContext, WebViewBuilder};

#[cfg(target_os = "windows")]
use tao::platform::windows::WindowExtWindows;

const INSTALLER_ICON_PNG: &[u8] = include_bytes!("../../icons/installer-128x128.png");
const UNINSTALLER_ICON_PNG: &[u8] = include_bytes!("../../icons/uninstaller-128x128.png");

#[derive(Clone, Debug)]
struct CliArgs {
    mode: String,
    version: String,
    default_user_dir: String,
    default_all_dir: String,
    default_scope: String,
    default_language: String,
    response_file: Option<PathBuf>,
    progress_file: Option<PathBuf>,
    parent_pid: Option<u32>,
    webview_data_dir: Option<PathBuf>,
}

impl Default for CliArgs {
    fn default() -> Self {
        Self {
            mode: "install".to_string(),
            version: "0.6.3".to_string(),
            default_user_dir: String::new(),
            default_all_dir: String::new(),
            default_scope: "current".to_string(),
            default_language: "en".to_string(),
            response_file: None,
            progress_file: None,
            parent_pid: None,
            webview_data_dir: None,
        }
    }
}

fn parse_args() -> CliArgs {
    let mut cfg = CliArgs::default();
    let mut args = env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--mode" => {
                if let Some(v) = args.next() {
                    cfg.mode = v;
                }
            }
            "--version" => {
                if let Some(v) = args.next() {
                    cfg.version = v;
                }
            }
            "--default-user-dir" => {
                if let Some(v) = args.next() {
                    cfg.default_user_dir = v;
                }
            }
            "--default-all-dir" => {
                if let Some(v) = args.next() {
                    cfg.default_all_dir = v;
                }
            }
            "--default-scope" => {
                if let Some(v) = args.next() {
                    cfg.default_scope = v;
                }
            }
            "--language" => {
                if let Some(v) = args.next() {
                    if matches!(
                        v.as_str(),
                        "en" | "fr" | "de" | "es" | "pl" | "it" | "pt" | "nl"
                    ) {
                        cfg.default_language = v;
                    }
                }
            }
            "--response-file" => {
                if let Some(v) = args.next() {
                    cfg.response_file = Some(PathBuf::from(v));
                }
            }
            "--progress-file" => {
                if let Some(v) = args.next() {
                    cfg.progress_file = Some(PathBuf::from(v));
                }
            }
            "--parent-pid" => {
                if let Some(v) = args.next() {
                    if let Ok(pid) = v.parse::<u32>() {
                        if pid > 0 {
                            cfg.parent_pid = Some(pid);
                        }
                    }
                }
            }
            "--webview-data-dir" => {
                if let Some(v) = args.next() {
                    if !v.is_empty() {
                        cfg.webview_data_dir = Some(PathBuf::from(v));
                    }
                }
            }
            _ => {}
        }
    }
    cfg
}

fn encode_base64(data: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((data.len() + 2) / 3 * 4);
    for chunk in data.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((n >> 18) & 63) as usize] as char);
        out.push(TABLE[((n >> 12) & 63) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((n >> 6) & 63) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(n & 63) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

#[cfg(target_os = "windows")]
fn apply_dark_titlebar(window: &tao::window::Window) {
    #[link(name = "dwmapi")]
    extern "system" {
        fn DwmSetWindowAttribute(
            hwnd: isize,
            dw_attribute: u32,
            pv_attribute: *const i32,
            cb_attribute: u32,
        ) -> i32;
    }

    let hwnd = window.hwnd() as isize;
    let enable: i32 = 1;
    unsafe {
        let _ = DwmSetWindowAttribute(hwnd, 20, &enable, std::mem::size_of::<i32>() as u32);
        let _ = DwmSetWindowAttribute(hwnd, 19, &enable, std::mem::size_of::<i32>() as u32);
        // DWMWA_CAPTION_COLOR (35): #0D1117 in COLORREF (0x00BBGGRR)
        let caption_color: i32 = 0x0017_110D;
        let _ = DwmSetWindowAttribute(
            hwnd,
            35,
            &caption_color,
            std::mem::size_of::<i32>() as u32,
        );
        // DWMWA_BORDER_COLOR (34): #292E36 in COLORREF (0x00BBGGRR)
        let border_color: i32 = 0x0036_2E29;
        let _ = DwmSetWindowAttribute(
            hwnd,
            34,
            &border_color,
            std::mem::size_of::<i32>() as u32,
        );
        // DWMWA_WINDOW_CORNER_PREFERENCE (33): DWMWCP_ROUND (2)
        let corner_pref: i32 = 2;
        let _ = DwmSetWindowAttribute(
            hwnd,
            33,
            &corner_pref,
            std::mem::size_of::<i32>() as u32,
        );
    }
}

#[cfg(not(target_os = "windows"))]
fn apply_dark_titlebar(_window: &tao::window::Window) {}

#[cfg(target_os = "windows")]
fn is_parent_exited(parent_pid: u32) -> bool {
    #[link(name = "kernel32")]
    extern "system" {
        fn OpenProcess(
            dw_desired_access: u32,
            b_inherit_handle: i32,
            dw_process_id: u32,
        ) -> isize;
        fn WaitForSingleObject(h_handle: isize, dw_milliseconds: u32) -> u32;
        fn CloseHandle(h_object: isize) -> i32;
        fn GetLastError() -> u32;
    }

    const SYNCHRONIZE: u32 = 0x0010_0000;
    const WAIT_OBJECT_0: u32 = 0;
    const ERROR_INVALID_PARAMETER: u32 = 87;

    unsafe {
        let handle = OpenProcess(SYNCHRONIZE, 0, parent_pid);
        if handle == 0 {
            return GetLastError() == ERROR_INVALID_PARAMETER;
        }
        let wait = WaitForSingleObject(handle, 0);
        let _ = CloseHandle(handle);
        wait == WAIT_OBJECT_0
    }
}

#[cfg(not(target_os = "windows"))]
fn is_parent_exited(_parent_pid: u32) -> bool {
    false
}

#[derive(Deserialize)]
#[serde(tag = "type")]
enum IpcMessage {
    #[serde(rename = "drag")]
    Drag,
    #[serde(rename = "browse")]
    Browse { current_dir: String },
    #[serde(rename = "confirm")]
    Confirm {
        action: String,
        scope: String,
        dir: String,
        language: String,
        #[serde(default)]
        desktop_shortcut: bool,
        #[serde(default)]
        startmenu_shortcut: bool,
        #[serde(default)]
        run_app: bool,
    },
    #[serde(rename = "cancel")]
    Cancel,
    #[serde(rename = "close_app_response")]
    CloseAppResponse { close: bool },
}

#[derive(Debug)]
enum UserEvent {
    Ipc(String),
    Progress(u8, String),
    ProgressDone,
}

fn write_response(
    path: &Option<PathBuf>,
    action: &str,
    scope: &str,
    dir: &str,
    language: &str,
    desktop_shortcut: bool,
    startmenu_shortcut: bool,
    run_app: bool,
) {
    if let Some(ref p) = path {
        let content = format!(
            "action={}\nscope={}\ndir={}\nlanguage={}\ndesktop_shortcut={}\nstartmenu_shortcut={}\nrun_app={}\n",
            action,
            scope,
            dir,
            language,
            if desktop_shortcut { "1" } else { "0" },
            if startmenu_shortcut { "1" } else { "0" },
            if run_app { "1" } else { "0" }
        );
        let tmp = p.with_extension("tmp");
        if fs::write(&tmp, &content).is_ok() {
            if fs::rename(&tmp, p).is_err() {
                let _ = fs::write(p, &content);
                let _ = fs::remove_file(&tmp);
            }
        } else {
            let _ = fs::write(p, &content);
        }
    }
}

fn write_close_app_response(progress_file: &Option<PathBuf>, close: bool) {
    if let Some(dir) = progress_file.as_ref().and_then(|p| p.parent()) {
        let target = dir.join("close-app.txt");
        let tmp = dir.join("close-app.tmp");
        let content = if close { "1" } else { "0" };
        if fs::write(&tmp, content).is_ok() {
            if fs::rename(&tmp, &target).is_err() {
                let _ = fs::write(&target, content);
                let _ = fs::remove_file(&tmp);
            }
        } else {
            let _ = fs::write(&target, content);
        }
    }
}

fn build_html(cfg: &CliArgs) -> String {
    let icon_bytes = if cfg.mode == "uninstall" {
        UNINSTALLER_ICON_PNG
    } else {
        INSTALLER_ICON_PNG
    };
    let icon_b64 = encode_base64(icon_bytes);
    let mode_json = serde_json::to_string(&cfg.mode).unwrap_or_else(|_| "\"install\"".into());
    let version_json = serde_json::to_string(&cfg.version).unwrap_or_else(|_| "\"0.5.1\"".into());
    let user_dir_json =
        serde_json::to_string(&cfg.default_user_dir).unwrap_or_else(|_| "\"\"".into());
    let all_dir_json =
        serde_json::to_string(&cfg.default_all_dir).unwrap_or_else(|_| "\"\"".into());
    let scope_json =
        serde_json::to_string(&cfg.default_scope).unwrap_or_else(|_| "\"current\"".into());
    let lang_json =
        serde_json::to_string(&cfg.default_language).unwrap_or_else(|_| "\"en\"".into());

    format!(
        r##"<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  * {{
    box-sizing: border-box;
    user-select: none;
    -webkit-user-select: none;
  }}
  @supports not (selector(::-webkit-scrollbar)) {{
    * {{
      scrollbar-width: thin;
      scrollbar-color: #21262D transparent;
    }}
  }}
  ::-webkit-scrollbar {{
    width: 6px;
    height: 6px;
  }}
  ::-webkit-scrollbar-track,
  ::-webkit-scrollbar-corner {{
    background: transparent;
  }}
  ::-webkit-scrollbar-button,
  ::-webkit-scrollbar-button:single-button,
  ::-webkit-scrollbar-button:start:decrement,
  ::-webkit-scrollbar-button:end:increment {{
    display: none;
    width: 0;
    height: 0;
  }}
  ::-webkit-scrollbar-thumb {{
    background: #21262D;
    border-radius: 9999px;
  }}
  ::-webkit-scrollbar-thumb:hover {{
    background: #30363D;
  }}
  ::-webkit-scrollbar-thumb:active {{
    background: #3B434B;
  }}
  html, body {{
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: #0D1117;
    color: #E6EDF3;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    overflow: hidden;
  }}
  .app {{
    display: flex;
    flex-direction: column;
    height: 100vh;
    background: #0D1117;
    border: 1px solid rgba(240, 246, 252, 0.12);
  }}
  .header {{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 22px;
    background: transparent;
    border-bottom: 1px solid rgba(240, 246, 252, 0.08);
    cursor: default;
  }}
  .header-close {{
    margin-left: auto;
    align-self: flex-start;
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: 6px;
    background: transparent;
    border: none;
    color: #8B949E;
    font-size: 16px;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }}
  .header-close:hover {{
    background: rgba(240, 246, 252, 0.08);
    color: #E6EDF3;
  }}
  .header img {{
    width: 32px;
    height: 32px;
    border-radius: 7px;
    flex-shrink: 0;
  }}
  .header-text h1 {{
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: #E6EDF3;
  }}
  .header-text p {{
    margin: 2px 0 0;
    font-size: 12px;
    color: #8B949E;
  }}
  .content {{
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 18px 22px 6px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }}
  .dropdown {{
    position: relative;
    width: 240px;
    max-width: 100%;
  }}
  .dropdown-trigger {{
    width: 100%;
    height: 36px;
    padding: 0 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #161B22;
    border: 1px solid rgba(240, 246, 252, 0.1);
    border-radius: 6px;
    color: #E6EDF3;
    font-size: 13px;
    font-weight: 500;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;
  }}
  .dropdown-trigger:hover {{
    background: #1C2128;
    border-color: rgba(240, 246, 252, 0.2);
  }}
  .dropdown.is-open .dropdown-trigger,
  .dropdown-trigger.open {{
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
    border-color: #2F81F7;
    border-bottom-color: rgba(240, 246, 252, 0.1);
  }}
  .dropdown-trigger:focus {{
    outline: none;
    border-color: #2F81F7;
  }}
  .dropdown-chevron {{
    flex-shrink: 0;
    transition: transform 0.15s ease;
  }}
  .dropdown.is-open .dropdown-chevron,
  .dropdown-trigger.open .dropdown-chevron {{
    transform: rotate(180deg);
  }}
  .dropdown-menu {{
    position: fixed;
    max-height: 155px;
    overflow-y: auto;
    background: #161B22;
    border: 1px solid #2F81F7;
    border-top: none;
    border-radius: 0 0 6px 6px;
    padding: 4px;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5);
    z-index: 20;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }}
  .dropdown-option {{
    width: 100%;
    height: 32px;
    flex-shrink: 0;
    padding: 0 10px;
    border-radius: 5px;
    background: transparent;
    border: none;
    color: #8B949E;
    font-size: 13px;
    font-weight: 500;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    text-align: left;
    transition: background 0.12s ease, color 0.12s ease;
  }}
  .dropdown-option:hover {{
    background: rgba(47, 129, 247, 0.12);
    color: #E6EDF3;
  }}
  .dropdown-option.active {{
    color: #2F81F7;
    font-weight: 600;
  }}
  .dropdown-check {{
    opacity: 0;
    font-size: 13px;
    color: #2F81F7;
  }}
  .dropdown-option.active .dropdown-check {{
    opacity: 1;
  }}
  .section-title {{
    margin: 0 0 10px;
    font-size: 13px;
    font-weight: 600;
    color: #E6EDF3;
  }}
  .radio-group {{
    display: flex;
    flex-direction: column;
    gap: 8px;
  }}
  .radio-card {{
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-height: 58px;
    box-sizing: border-box;
    padding: 11px 14px;
    background: transparent;
    border: 1px solid rgba(240, 246, 252, 0.1);
    border-radius: 7px;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;
  }}
  .radio-card:hover {{
    border-color: rgba(240, 246, 252, 0.2);
    background: rgba(240, 246, 252, 0.03);
  }}
  .radio-card.selected {{
    border-color: #2F81F7;
    background: rgba(47, 129, 247, 0.08);
  }}
  .radio-dot {{
    width: 15px;
    height: 15px;
    margin-top: 2px;
    border-radius: 50%;
    border: 1.5px solid rgba(240, 246, 252, 0.28);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}
  .radio-card.selected .radio-dot {{
    border-color: #2F81F7;
    background: #2F81F7;
  }}
  .radio-dot::after {{
    content: "";
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #FFFFFF;
    opacity: 0;
  }}
  .radio-card.selected .radio-dot::after {{
    opacity: 1;
  }}
  .radio-label {{
    font-size: 13px;
    font-weight: 600;
    color: #E6EDF3;
  }}
  .radio-desc {{
    margin-top: 2px;
    font-size: 12px;
    color: #8B949E;
  }}
  .field-label {{
    display: block;
    margin-bottom: 8px;
    font-size: 12.5px;
    color: #8B949E;
    font-weight: 500;
  }}
  .path-row {{
    display: flex;
    gap: 8px;
    align-items: center;
  }}
  .path-input {{
    flex: 1;
    height: 32px;
    padding: 0 11px;
    background: #161B22;
    border: 1px solid rgba(240, 246, 252, 0.1);
    border-radius: 6px;
    color: #E6EDF3;
    font-size: 12.5px;
    font-family: "Segoe UI", system-ui, sans-serif;
    outline: none;
    user-select: text;
    -webkit-user-select: text;
    transition: border-color 0.15s ease;
  }}
  .path-input:hover {{
    border-color: rgba(240, 246, 252, 0.2);
  }}
  .path-input:focus {{
    border-color: #2F81F7;
  }}
  .meta-note {{
    margin: 10px 0 0;
    font-size: 12px;
    color: #8B949E;
  }}
  .checkbox-list {{
    display: flex;
    flex-direction: column;
    gap: 8px;
  }}
  .checkbox-item {{
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 0;
    font-size: 13px;
    color: #E6EDF3;
    cursor: pointer;
  }}
  .checkbox-item:hover {{
    color: #FFFFFF;
  }}
  .checkbox-item input[type="checkbox"] {{
    width: 15px;
    height: 15px;
    margin: 0;
    accent-color: #2F81F7;
    cursor: pointer;
  }}
  .uninstall-heading {{
    margin: 0 0 8px;
    font-size: 15px;
    font-weight: 600;
    color: #E6EDF3;
  }}
  .progress-wrap {{
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 32px;
  }}
  .progress-header {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }}
  .progress-label {{
    font-size: 13px;
    font-weight: 500;
    color: #E6EDF3;
  }}
  .progress-pct {{
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: #8B949E;
  }}
  .progress-track {{
    width: 100%;
    height: 4px;
    background: rgba(240, 246, 252, 0.1);
    border-radius: 999px;
    overflow: hidden;
  }}
  .progress-fill {{
    width: 0%;
    height: 100%;
    background: #2F81F7;
    border-radius: 999px;
    transition: width 0.2s ease;
  }}
  .footer {{
    padding: 12px 22px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }}
  .footer-right {{
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
  }}
  button {{
    height: 32px;
    padding: 0 15px;
    border-radius: 6px;
    font-size: 12.5px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
    border: 1px solid transparent;
    transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
  }}
  .btn-secondary {{
    background: #161B22;
    border-color: rgba(240, 246, 252, 0.1);
    color: #E6EDF3;
  }}
  .btn-secondary:hover {{
    background: #1C2128;
    border-color: rgba(240, 246, 252, 0.2);
  }}
  .btn-primary {{
    background: #2F81F7;
    color: #FFFFFF;
  }}
  .btn-primary:hover {{
    background: #388BFD;
  }}
  .btn-danger {{
    background: #DA3633;
    color: #FFFFFF;
  }}
  .btn-danger:hover {{
    background: #E5534B;
  }}
  .btn-danger-muted {{
    background: rgba(248, 81, 73, 0.12);
    border: 1px solid rgba(248, 81, 73, 0.3);
    color: #F85149;
  }}
  .btn-danger-muted:hover {{
    background: rgba(248, 81, 73, 0.2);
    border-color: rgba(248, 81, 73, 0.45);
    color: #FF7B72;
  }}
  .hidden {{
    display: none !important;
  }}
  .confirm-backdrop {{
    position: fixed;
    inset: 0;
    background: rgba(1, 4, 9, 0.72);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    z-index: 50;
  }}
  .confirm-card {{
    width: 100%;
    max-width: 360px;
    background: #161B22;
    border: 1px solid rgba(240, 246, 252, 0.12);
    border-radius: 8px;
    padding: 18px 20px;
    box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6);
  }}
  .confirm-title {{
    margin: 0 0 6px;
    font-size: 15px;
    font-weight: 600;
    color: #E6EDF3;
  }}
  .confirm-body {{
    margin: 0 0 16px;
    font-size: 13px;
    line-height: 1.45;
    color: #8B949E;
  }}
  .confirm-actions {{
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }}
</style>
</head>
<body>
  <div class="app">
    <div class="header" onmousedown="if(event.button===0 && !event.target.closest('button')) send({{type:'drag'}})">
      <img src="data:image/png;base64,{icon_b64}" alt="Markdown Viewer" />
      <div class="header-text">
        <h1>Markdown Viewer</h1>
        <p id="subtitle"></p>
      </div>
      <button class="header-close" type="button" aria-label="Close" onclick="requestCancel()">&#x2715;</button>
    </div>

    <!-- Install Page 1: Language -->
    <div id="page-lang" class="content hidden">
      <div id="lang-title" class="section-title">Choose language</div>
      <div id="lang-dropdown" class="dropdown">
        <button id="lang-trigger" type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false" onclick="toggleLangMenu(event)">
          <span id="lang-trigger-label">English</span>
          <svg class="dropdown-chevron" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8B949E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div id="lang-menu" class="dropdown-menu hidden" role="listbox">
          <button id="lang-opt-en" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('en')">
            <span>English</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
          <button id="lang-opt-fr" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('fr')">
            <span>French</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
          <button id="lang-opt-de" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('de')">
            <span>Deutsch</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
          <button id="lang-opt-es" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('es')">
            <span>Espa&#x00f1;ol</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
          <button id="lang-opt-pl" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('pl')">
            <span>Polski</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
          <button id="lang-opt-it" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('it')">
            <span>Italiano</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
          <button id="lang-opt-pt" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('pt')">
            <span>Portugu&#x00ea;s</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
          <button id="lang-opt-nl" type="button" class="dropdown-option" role="option" onclick="chooseLanguage('nl')">
            <span>Nederlands</span>
            <span class="dropdown-check">&#x2713;</span>
          </button>
        </div>
      </div>
      <p id="lang-note" class="meta-note">Select the language for setup and Markdown Viewer.</p>
    </div>

    <!-- Install Page 2: Scope -->
    <div id="page-scope" class="content hidden">
      <div id="scope-title" class="section-title">Choose installation scope</div>
      <div class="radio-group">
        <div id="opt-current" class="radio-card" onclick="selectScope('current')">
          <div class="radio-dot"></div>
          <div>
            <div id="scope-current-label" class="radio-label">Current user (Recommended)</div>
            <div id="scope-current-desc" class="radio-desc">Installs for your account only. No administrator rights required.</div>
          </div>
        </div>
        <div id="opt-all" class="radio-card" onclick="selectScope('all')">
          <div class="radio-dot"></div>
          <div>
            <div id="scope-all-label" class="radio-label">All users (Administrator)</div>
            <div id="scope-all-desc" class="radio-desc">Installs for everyone on this computer in Program Files.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Install Page 3: Location -->
    <div id="page-dir" class="content hidden">
      <label id="dir-label" class="field-label" for="install-dir">Install Location</label>
      <div class="path-row">
        <input id="install-dir" class="path-input" type="text" spellcheck="false" />
        <button id="btn-browse" class="btn-secondary" type="button" onclick="browseDir()">Browse...</button>
      </div>
      <p class="meta-note" id="scope-summary"></p>
    </div>

    <!-- Install Page 4: Shortcuts & Launch -->
    <div id="page-options" class="content hidden">
      <div id="options-title" class="section-title">Installation Options</div>
      <div class="checkbox-list">
        <label class="checkbox-item">
          <input id="chk-desktop" type="checkbox" checked />
          <span id="lbl-desktop">Create desktop shortcut</span>
        </label>
        <label class="checkbox-item">
          <input id="chk-startmenu" type="checkbox" checked />
          <span id="lbl-startmenu">Create Start Menu shortcut</span>
        </label>
        <label class="checkbox-item">
          <input id="chk-run" type="checkbox" checked />
          <span id="lbl-run">Launch Markdown Viewer after installation</span>
        </label>
      </div>
    </div>

    <!-- Uninstall Page -->
    <div id="page-uninstall" class="content hidden">
      <div id="uninstall-heading" class="uninstall-heading">Uninstall Markdown Viewer?</div>
      <p id="uninstall-status" class="meta-note">Status: Ready to remove application files and shortcuts.</p>
    </div>

    <!-- Progress Page -->
    <div id="page-progress" class="content hidden">
      <div class="progress-wrap">
        <div class="progress-header">
          <span id="progress-label" class="progress-label"></span>
          <span id="progress-pct" class="progress-pct">0%</span>
        </div>
        <div id="progress-track" class="progress-track">
          <div id="progress-fill" class="progress-fill"></div>
        </div>
      </div>
    </div>

    <div id="footer" class="footer">
      <button id="btn-back" class="btn-secondary hidden" type="button" onclick="goBack()">&lt; Back</button>
      <div class="footer-right">
        <button id="btn-cancel" class="btn-secondary" type="button" onclick="requestCancel()">Cancel</button>
        <button id="btn-next" class="btn-primary hidden" type="button" onclick="goNext()">Next &gt;</button>
        <button id="btn-install" class="btn-primary hidden" type="button" onclick="confirmInstall()">Install</button>
        <button id="btn-uninstall" class="btn-danger hidden" type="button" onclick="confirmUninstall()">Uninstall</button>
      </div>
    </div>
  </div>

  <!-- Cancel Confirmation Overlay -->
  <div id="confirm-overlay" class="confirm-backdrop hidden" onclick="if(event.target===this) dismissCancel()">
    <div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <h2 id="confirm-title" class="confirm-title">Cancel setup?</h2>
      <p id="confirm-body" class="confirm-body">Are you sure you want to cancel the installation?</p>
      <div class="confirm-actions">
        <button id="btn-confirm-yes" class="btn-danger-muted" type="button" onclick="cancelSetup()">Yes, quit</button>
        <button id="btn-confirm-continue" class="btn-primary" type="button" onclick="dismissCancel()">Continue</button>
      </div>
    </div>
  </div>

  <!-- Close Running App Confirmation Overlay -->
  <div id="close-app-overlay" class="confirm-backdrop hidden">
    <div class="confirm-card" role="dialog" aria-modal="true" aria-labelledby="close-app-title">
      <h2 id="close-app-title" class="confirm-title">Markdown Viewer is running</h2>
      <p id="close-app-body" class="confirm-body">Markdown Viewer must be closed to continue. Close it automatically?</p>
      <div class="confirm-actions">
        <button id="btn-close-app-cancel" class="btn-secondary" type="button" onclick="respondCloseApp(false)">Cancel</button>
        <button id="btn-close-app-confirm" class="btn-primary" type="button" onclick="respondCloseApp(true)">Close &amp; Continue</button>
      </div>
    </div>
  </div>

<script>
  const MODE = {mode_json};
  const VERSION = {version_json};
  const DEFAULT_USER_DIR = {user_dir_json};
  const DEFAULT_ALL_DIR = {all_dir_json};
  const LANG_LABELS = {{
    en: "English",
    fr: "French",
    de: "Deutsch",
    es: "Español",
    pl: "Polski",
    it: "Italiano",
    pt: "Português",
    nl: "Nederlands"
  }};
  const SUPPORTED_LANGS = Object.keys(LANG_LABELS);
  let scope = {scope_json} === "all" ? "all" : "current";
  const initialLang = {lang_json};
  let lang = Object.prototype.hasOwnProperty.call(LANG_LABELS, initialLang) ? initialLang : "en";
  let currentPage = 1;
  let customDirEdited = false;

  const I18N = {{
    en: {{
      setupSubtitle: `v${{VERSION}} — Windows Setup`,
      uninstallSubtitle: `v${{VERSION}} — Uninstall`,
      langTitle: "Choose language",
      langNote: "Select the language for setup and Markdown Viewer.",
      scopeTitle: "Choose installation scope",
      currentLabel: "Current user (Recommended)",
      currentDesc: "Installs for your account only. No administrator rights required.",
      allLabel: "All users (Administrator)",
      allDesc: "Installs for everyone on this computer in Program Files.",
      dirLabel: "Install Location",
      browse: "Browse...",
      optionsTitle: "Installation Options",
      chkDesktop: "Create desktop shortcut",
      chkStartMenu: "Create Start Menu shortcut",
      chkRun: "Launch Markdown Viewer after installation",
      scopeSummaryCurrent: "Scope: Current user (Recommended)",
      scopeSummaryAll: "Scope: All users (Administrator)",
      uninstallHeading: "Uninstall Markdown Viewer?",
      uninstallStatus: "Status: Ready to remove application files and shortcuts.",
      back: "< Back",
      cancel: "Cancel",
      next: "Next >",
      install: "Install",
      uninstall: "Uninstall",
      cancelInstallTitle: "Cancel setup?",
      cancelInstallBody: "Are you sure you want to cancel the installation?",
      cancelUninstallTitle: "Cancel uninstall?",
      cancelUninstallBody: "Are you sure you want to cancel?",
      confirmContinue: "Continue",
      confirmYesCancel: "Yes, quit",
      closeAppTitle: "Markdown Viewer is running",
      closeAppBody: "Markdown Viewer must be closed to continue. Close it automatically?",
      closeAppConfirm: "Close & Continue",
      closeAppCancel: "Cancel",
      progressStages: {{
        preparing: "Preparing installation...",
        extracting: "Extracting files...",
        shortcuts: "Creating shortcuts...",
        finalizing: "Finalizing installation...",
        closingApp: "Closing Markdown Viewer...",
        removingFiles: "Removing application files...",
        removingShortcuts: "Removing shortcuts...",
        done: "Done"
      }}
    }},
    fr: {{
      setupSubtitle: `v${{VERSION}} — Installation Windows`,
      uninstallSubtitle: `v${{VERSION}} — Désinstallation`,
      langTitle: "Choisir la langue",
      langNote: "Choisissez la langue de l'installation et de Markdown Viewer.",
      scopeTitle: "Type d'installation",
      currentLabel: "Utilisateur actuel (Recommandé)",
      currentDesc: "Installe uniquement pour votre session. Aucun droit administrateur requis.",
      allLabel: "Tous les utilisateurs (Administrateur)",
      allDesc: "Installe pour tous les utilisateurs dans Program Files.",
      dirLabel: "Dossier d'installation",
      browse: "Parcourir...",
      optionsTitle: "Options d'installation",
      chkDesktop: "Créer un raccourci sur le Bureau",
      chkStartMenu: "Créer un raccourci dans le menu Démarrer",
      chkRun: "Lancer Markdown Viewer après l'installation",
      scopeSummaryCurrent: "Portée : Utilisateur actuel (Recommandé)",
      scopeSummaryAll: "Portée : Tous les utilisateurs (Administrateur)",
      uninstallHeading: "Désinstaller Markdown Viewer ?",
      uninstallStatus: "Statut : Prêt à supprimer l'application et les raccourcis.",
      back: "< Retour",
      cancel: "Annuler",
      next: "Suivant >",
      install: "Installer",
      uninstall: "Désinstaller",
      cancelInstallTitle: "Annuler l'installation ?",
      cancelInstallBody: "Êtes-vous sûr de vouloir annuler l'installation ?",
      cancelUninstallTitle: "Annuler la désinstallation ?",
      cancelUninstallBody: "Êtes-vous sûr de vouloir annuler ?",
      confirmContinue: "Continuer",
      confirmYesCancel: "Oui, quitter",
      closeAppTitle: "Markdown Viewer est en cours d'exécution",
      closeAppBody: "Markdown Viewer doit être fermé pour continuer. Le fermer automatiquement ?",
      closeAppConfirm: "Fermer et continuer",
      closeAppCancel: "Annuler",
      progressStages: {{
        preparing: "Préparation de l'installation...",
        extracting: "Extraction des fichiers...",
        shortcuts: "Création des raccourcis...",
        finalizing: "Finalisation de l'installation...",
        closingApp: "Fermeture de Markdown Viewer...",
        removingFiles: "Suppression des fichiers...",
        removingShortcuts: "Suppression des raccourcis...",
        done: "Terminé"
      }}
    }},
    de: {{
      setupSubtitle: `v${{VERSION}} — Windows-Installation`,
      uninstallSubtitle: `v${{VERSION}} — Deinstallation`,
      langTitle: "Sprache wählen",
      langNote: "Wählen Sie die Sprache für die Installation und Markdown Viewer.",
      scopeTitle: "Installationsbereich wählen",
      currentLabel: "Aktueller Benutzer (Empfohlen)",
      currentDesc: "Nur für Ihr Benutzerkonto installieren. Keine Administratorrechte erforderlich.",
      allLabel: "Alle Benutzer (Administrator)",
      allDesc: "Für alle Benutzer dieses Computers in Program Files installieren.",
      dirLabel: "Installationsordner",
      browse: "Durchsuchen...",
      optionsTitle: "Installationsoptionen",
      chkDesktop: "Desktopverknüpfung erstellen",
      chkStartMenu: "Startmenü-Verknüpfung erstellen",
      chkRun: "Markdown Viewer nach der Installation starten",
      scopeSummaryCurrent: "Bereich: Aktueller Benutzer (Empfohlen)",
      scopeSummaryAll: "Bereich: Alle Benutzer (Administrator)",
      uninstallHeading: "Markdown Viewer deinstallieren?",
      uninstallStatus: "Status: Bereit zum Entfernen von Anwendungsdateien und Verknüpfungen.",
      back: "< Zurück",
      cancel: "Abbrechen",
      next: "Weiter >",
      install: "Installieren",
      uninstall: "Deinstallieren",
      cancelInstallTitle: "Installation abbrechen?",
      cancelInstallBody: "Möchten Sie die Installation wirklich abbrechen?",
      cancelUninstallTitle: "Deinstallation abbrechen?",
      cancelUninstallBody: "Möchten Sie wirklich abbrechen?",
      confirmContinue: "Fortfahren",
      confirmYesCancel: "Ja, beenden",
      closeAppTitle: "Markdown Viewer wird ausgeführt",
      closeAppBody: "Markdown Viewer muss geschlossen werden, um fortzufahren. Automatisch schließen?",
      closeAppConfirm: "Schließen & Fortfahren",
      closeAppCancel: "Abbrechen",
      progressStages: {{
        preparing: "Installation wird vorbereitet...",
        extracting: "Dateien werden entpackt...",
        shortcuts: "Verknüpfungen werden erstellt...",
        finalizing: "Installation wird abgeschlossen...",
        closingApp: "Markdown Viewer wird geschlossen...",
        removingFiles: "Anwendungsdateien werden entfernt...",
        removingShortcuts: "Verknüpfungen werden entfernt...",
        done: "Fertig"
      }}
    }},
    es: {{
      setupSubtitle: `v${{VERSION}} — Instalación para Windows`,
      uninstallSubtitle: `v${{VERSION}} — Desinstalación`,
      langTitle: "Elegir idioma",
      langNote: "Seleccione el idioma para la instalación y Markdown Viewer.",
      scopeTitle: "Elegir ámbito de instalación",
      currentLabel: "Usuario actual (Recomendado)",
      currentDesc: "Se instala solo para su cuenta. No se requieren permisos de administrador.",
      allLabel: "Todos los usuarios (Administrador)",
      allDesc: "Se instala para todos los usuarios de este equipo en Program Files.",
      dirLabel: "Carpeta de instalación",
      browse: "Examinar...",
      optionsTitle: "Opciones de instalación",
      chkDesktop: "Crear acceso directo en el Escritorio",
      chkStartMenu: "Crear acceso directo en el menú Inicio",
      chkRun: "Iniciar Markdown Viewer después de la instalación",
      scopeSummaryCurrent: "Ámbito: Usuario actual (Recomendado)",
      scopeSummaryAll: "Ámbito: Todos los usuarios (Administrador)",
      uninstallHeading: "¿Desinstalar Markdown Viewer?",
      uninstallStatus: "Estado: Listo para eliminar los archivos de la aplicación y los accesos directos.",
      back: "< Atrás",
      cancel: "Cancelar",
      next: "Siguiente >",
      install: "Instalar",
      uninstall: "Desinstalar",
      cancelInstallTitle: "¿Cancelar la instalación?",
      cancelInstallBody: "¿Seguro que desea cancelar la instalación?",
      cancelUninstallTitle: "¿Cancelar la desinstalación?",
      cancelUninstallBody: "¿Seguro que desea cancelar?",
      confirmContinue: "Continuar",
      confirmYesCancel: "Sí, salir",
      closeAppTitle: "Markdown Viewer está en ejecución",
      closeAppBody: "Markdown Viewer debe cerrarse para continuar. ¿Cerrarlo automáticamente?",
      closeAppConfirm: "Cerrar y continuar",
      closeAppCancel: "Cancelar",
      progressStages: {{
        preparing: "Preparando la instalación...",
        extracting: "Extrayendo archivos...",
        shortcuts: "Creando accesos directos...",
        finalizing: "Finalizando la instalación...",
        closingApp: "Cerrando Markdown Viewer...",
        removingFiles: "Eliminando archivos de la aplicación...",
        removingShortcuts: "Eliminando accesos directos...",
        done: "Listo"
      }}
    }},
    pl: {{
      setupSubtitle: `v${{VERSION}} — Instalacja Windows`,
      uninstallSubtitle: `v${{VERSION}} — Odinstalowywanie`,
      langTitle: "Wybierz język",
      langNote: "Wybierz język instalatora oraz aplikacji Markdown Viewer.",
      scopeTitle: "Wybierz zakres instalacji",
      currentLabel: "Bieżący użytkownik (Zalecane)",
      currentDesc: "Instaluje tylko dla Twojego konta. Uprawnienia administratora nie są wymagane.",
      allLabel: "Wszyscy użytkownicy (Administrator)",
      allDesc: "Instaluje dla wszystkich użytkowników tego komputera w folderze Program Files.",
      dirLabel: "Folder instalacji",
      browse: "Przeglądaj...",
      optionsTitle: "Opcje instalacji",
      chkDesktop: "Utwórz skrót na Pulpicie",
      chkStartMenu: "Utwórz skrót w menu Start",
      chkRun: "Uruchom Markdown Viewer po instalacji",
      scopeSummaryCurrent: "Zakres: Bieżący użytkownik (Zalecane)",
      scopeSummaryAll: "Zakres: Wszyscy użytkownicy (Administrator)",
      uninstallHeading: "Odinstalować Markdown Viewer?",
      uninstallStatus: "Status: Gotowy do usunięcia plików aplikacji i skrótów.",
      back: "< Wstecz",
      cancel: "Anuluj",
      next: "Dalej >",
      install: "Zainstaluj",
      uninstall: "Odinstaluj",
      cancelInstallTitle: "Anulować instalację?",
      cancelInstallBody: "Czy na pewno chcesz anulować instalację?",
      cancelUninstallTitle: "Anulować odinstalowywanie?",
      cancelUninstallBody: "Czy na pewno chcesz anulować?",
      confirmContinue: "Kontynuuj",
      confirmYesCancel: "Tak, zakończ",
      closeAppTitle: "Markdown Viewer jest uruchomiony",
      closeAppBody: "Markdown Viewer musi zostać zamknięty, aby kontynuować. Zamknąć go automatycznie?",
      closeAppConfirm: "Zamknij i kontynuuj",
      closeAppCancel: "Anuluj",
      progressStages: {{
        preparing: "Przygotowywanie instalacji...",
        extracting: "Wypakowywanie plików...",
        shortcuts: "Tworzenie skrótów...",
        finalizing: "Kończenie instalacji...",
        closingApp: "Zamykanie Markdown Viewer...",
        removingFiles: "Usuwanie plików aplikacji...",
        removingShortcuts: "Usuwanie skrótów...",
        done: "Gotowe"
      }}
    }},
    it: {{
      setupSubtitle: `v${{VERSION}} — Installazione Windows`,
      uninstallSubtitle: `v${{VERSION}} — Disinstallazione`,
      langTitle: "Scegli lingua",
      langNote: "Seleziona la lingua per l'installazione e per Markdown Viewer.",
      scopeTitle: "Scegli l'ambito di installazione",
      currentLabel: "Utente corrente (Consigliato)",
      currentDesc: "Installa solo per il tuo account. Non sono richiesti privilegi di amministratore.",
      allLabel: "Tutti gli utenti (Amministratore)",
      allDesc: "Installa per tutti gli utenti di questo computer in Program Files.",
      dirLabel: "Cartella di installazione",
      browse: "Sfoglia...",
      optionsTitle: "Opzioni di installazione",
      chkDesktop: "Crea collegamento sul Desktop",
      chkStartMenu: "Crea collegamento nel menu Start",
      chkRun: "Avvia Markdown Viewer al termine dell'installazione",
      scopeSummaryCurrent: "Ambito: Utente corrente (Consigliato)",
      scopeSummaryAll: "Ambito: Tutti gli utenti (Amministratore)",
      uninstallHeading: "Disinstallare Markdown Viewer?",
      uninstallStatus: "Stato: Pronto a rimuovere i file dell'applicazione e i collegamenti.",
      back: "< Indietro",
      cancel: "Annulla",
      next: "Avanti >",
      install: "Installa",
      uninstall: "Disinstalla",
      cancelInstallTitle: "Annullare l'installazione?",
      cancelInstallBody: "Vuoi davvero annullare l'installazione?",
      cancelUninstallTitle: "Annullare la disinstallazione?",
      cancelUninstallBody: "Vuoi davvero annullare?",
      confirmContinue: "Continua",
      confirmYesCancel: "Sì, esci",
      closeAppTitle: "Markdown Viewer è in esecuzione",
      closeAppBody: "Markdown Viewer deve essere chiuso per continuare. Chiuderlo automaticamente?",
      closeAppConfirm: "Chiudi e continua",
      closeAppCancel: "Annulla",
      progressStages: {{
        preparing: "Preparazione dell'installazione...",
        extracting: "Estrazione dei file...",
        shortcuts: "Creazione dei collegamenti...",
        finalizing: "Completamento dell'installazione...",
        closingApp: "Chiusura di Markdown Viewer...",
        removingFiles: "Rimozione dei file dell'applicazione...",
        removingShortcuts: "Rimozione dei collegamenti...",
        done: "Completato"
      }}
    }},
    pt: {{
      setupSubtitle: `v${{VERSION}} — Instalação no Windows`,
      uninstallSubtitle: `v${{VERSION}} — Desinstalação`,
      langTitle: "Escolher idioma",
      langNote: "Selecione o idioma da instalação e do Markdown Viewer.",
      scopeTitle: "Escolher tipo de instalação",
      currentLabel: "Utilizador atual (Recomendado)",
      currentDesc: "Instala apenas para a sua conta. Não requer privilégios de administrador.",
      allLabel: "Todos os utilizadores (Administrador)",
      allDesc: "Instala para todos neste computador em Program Files.",
      dirLabel: "Pasta de instalação",
      browse: "Procurar...",
      optionsTitle: "Opções de instalação",
      chkDesktop: "Criar atalho no Ambiente de Trabalho",
      chkStartMenu: "Criar atalho no Menu Iniciar",
      chkRun: "Iniciar o Markdown Viewer após a instalação",
      scopeSummaryCurrent: "Âmbito: Utilizador atual (Recomendado)",
      scopeSummaryAll: "Âmbito: Todos os utilizadores (Administrador)",
      uninstallHeading: "Desinstalar o Markdown Viewer?",
      uninstallStatus: "Estado: Pronto para remover os ficheiros da aplicação e os atalhos.",
      back: "< Anterior",
      cancel: "Cancelar",
      next: "Seguinte >",
      install: "Instalar",
      uninstall: "Desinstalar",
      cancelInstallTitle: "Cancelar instalação?",
      cancelInstallBody: "Tem a certeza de que pretende cancelar a instalação?",
      cancelUninstallTitle: "Cancelar desinstalação?",
      cancelUninstallBody: "Tem a certeza de que pretende cancelar?",
      confirmContinue: "Continuar",
      confirmYesCancel: "Sim, sair",
      closeAppTitle: "O Markdown Viewer está em execução",
      closeAppBody: "O Markdown Viewer tem de ser fechado para continuar. Fechar automaticamente?",
      closeAppConfirm: "Fechar e continuar",
      closeAppCancel: "Cancelar",
      progressStages: {{
        preparing: "A preparar a instalação...",
        extracting: "A extrair ficheiros...",
        shortcuts: "A criar atalhos...",
        finalizing: "A concluir a instalação...",
        closingApp: "A fechar o Markdown Viewer...",
        removingFiles: "A remover ficheiros da aplicação...",
        removingShortcuts: "A remover atalhos...",
        done: "Concluído"
      }}
    }},
    nl: {{
      setupSubtitle: `v${{VERSION}} — Windows-installatie`,
      uninstallSubtitle: `v${{VERSION}} — Verwijderen`,
      langTitle: "Taal kiezen",
      langNote: "Selecteer de taal voor de installatie en Markdown Viewer.",
      scopeTitle: "Installatiebereik kiezen",
      currentLabel: "Huidige gebruiker (Aanbevolen)",
      currentDesc: "Installeert alleen voor uw account. Geen administratorrechten vereist.",
      allLabel: "Alle gebruikers (Administrator)",
      allDesc: "Installeert voor iedereen op deze computer in Program Files.",
      dirLabel: "Installatiemap",
      browse: "Bladeren...",
      optionsTitle: "Installatieopties",
      chkDesktop: "Snelkoppeling op het bureaublad maken",
      chkStartMenu: "Snelkoppeling in het startmenu maken",
      chkRun: "Markdown Viewer starten na installatie",
      scopeSummaryCurrent: "Bereik: Huidige gebruiker (Aanbevolen)",
      scopeSummaryAll: "Bereik: Alle gebruikers (Administrator)",
      uninstallHeading: "Markdown Viewer verwijderen?",
      uninstallStatus: "Status: Gereed om toepassingsbestanden en snelkoppelingen te verwijderen.",
      back: "< Vorige",
      cancel: "Annuleren",
      next: "Volgende >",
      install: "Installeren",
      uninstall: "Verwijderen",
      cancelInstallTitle: "Installatie annuleren?",
      cancelInstallBody: "Weet u zeker dat u de installatie wilt annuleren?",
      cancelUninstallTitle: "Verwijderen annuleren?",
      cancelUninstallBody: "Weet u zeker dat u wilt annuleren?",
      confirmContinue: "Doorgaan",
      confirmYesCancel: "Ja, afsluiten",
      closeAppTitle: "Markdown Viewer wordt uitgevoerd",
      closeAppBody: "Markdown Viewer moet worden gesloten om door te gaan. Automatisch sluiten?",
      closeAppConfirm: "Sluiten en doorgaan",
      closeAppCancel: "Annuleren",
      progressStages: {{
        preparing: "Installatie voorbereiden...",
        extracting: "Bestanden uitpakken...",
        shortcuts: "Snelkoppelingen maken...",
        finalizing: "Installatie voltooien...",
        closingApp: "Markdown Viewer sluiten...",
        removingFiles: "Toepassingsbestanden verwijderen...",
        removingShortcuts: "Snelkoppelingen verwijderen...",
        done: "Voltooid"
      }}
    }}
  }};

  const subtitleEl = document.getElementById("subtitle");
  const pageLang = document.getElementById("page-lang");
  const pageScope = document.getElementById("page-scope");
  const pageDir = document.getElementById("page-dir");
  const pageOptions = document.getElementById("page-options");
  const pageUninstall = document.getElementById("page-uninstall");
  const pageProgress = document.getElementById("page-progress");
  const footerEl = document.getElementById("footer");
  const headerCloseBtn = document.querySelector(".header-close");
  const progressLabel = document.getElementById("progress-label");
  const progressPct = document.getElementById("progress-pct");
  const progressFill = document.getElementById("progress-fill");
  const btnBack = document.getElementById("btn-back");
  const btnCancel = document.getElementById("btn-cancel");
  const btnNext = document.getElementById("btn-next");
  const btnInstall = document.getElementById("btn-install");
  const btnUninstall = document.getElementById("btn-uninstall");
  const dirInput = document.getElementById("install-dir");
  const scopeSummary = document.getElementById("scope-summary");

  dirInput.addEventListener("input", () => {{ customDirEdited = true; }});

  function send(msg) {{
    window.ipc.postMessage(JSON.stringify(msg));
  }}

  function defaultDirFor(s) {{
    return s === "all" ? DEFAULT_ALL_DIR : DEFAULT_USER_DIR;
  }}

  function applyTranslations() {{
    const t = I18N[lang];
    subtitleEl.textContent = MODE === "uninstall" ? t.uninstallSubtitle : t.setupSubtitle;
    document.getElementById("lang-title").textContent = t.langTitle;
    document.getElementById("lang-note").textContent = t.langNote;
    document.getElementById("scope-title").textContent = t.scopeTitle;
    document.getElementById("scope-current-label").textContent = t.currentLabel;
    document.getElementById("scope-current-desc").textContent = t.currentDesc;
    document.getElementById("scope-all-label").textContent = t.allLabel;
    document.getElementById("scope-all-desc").textContent = t.allDesc;
    document.getElementById("dir-label").textContent = t.dirLabel;
    document.getElementById("btn-browse").textContent = t.browse;
    document.getElementById("options-title").textContent = t.optionsTitle;
    document.getElementById("lbl-desktop").textContent = t.chkDesktop;
    document.getElementById("lbl-startmenu").textContent = t.chkStartMenu;
    document.getElementById("lbl-run").textContent = t.chkRun;
    document.getElementById("uninstall-heading").textContent = t.uninstallHeading;
    document.getElementById("uninstall-status").textContent = t.uninstallStatus;
    btnBack.textContent = t.back;
    btnCancel.textContent = t.cancel;
    btnNext.textContent = t.next;
    btnInstall.textContent = t.install;
    btnUninstall.textContent = t.uninstall;
    document.getElementById("confirm-title").textContent = MODE === "uninstall" ? t.cancelUninstallTitle : t.cancelInstallTitle;
    document.getElementById("confirm-body").textContent = MODE === "uninstall" ? t.cancelUninstallBody : t.cancelInstallBody;
    document.getElementById("btn-confirm-continue").textContent = t.confirmContinue;
    document.getElementById("btn-confirm-yes").textContent = t.confirmYesCancel;
    document.getElementById("close-app-title").textContent = t.closeAppTitle;
    document.getElementById("close-app-body").textContent = t.closeAppBody;
    document.getElementById("btn-close-app-confirm").textContent = t.closeAppConfirm;
    document.getElementById("btn-close-app-cancel").textContent = t.closeAppCancel;
    scopeSummary.textContent = scope === "all" ? t.scopeSummaryAll : t.scopeSummaryCurrent;
  }}

  const langTrigger = document.getElementById("lang-trigger");
  const langTriggerLabel = document.getElementById("lang-trigger-label");
  const langMenu = document.getElementById("lang-menu");
  const langDropdown = document.getElementById("lang-dropdown");

  function closeLangMenu() {{
    langMenu.classList.add("hidden");
    langDropdown.classList.remove("is-open");
    langTrigger.classList.remove("open");
    langTrigger.setAttribute("aria-expanded", "false");
  }}

  function updateLangMenuMaxHeight() {{
    const rect = langTrigger.getBoundingClientRect();
    langMenu.style.left = rect.left + "px";
    langMenu.style.top = rect.bottom + "px";
    langMenu.style.width = rect.width + "px";
    langMenu.style.maxHeight = Math.max(110, window.innerHeight - rect.bottom - 12) + "px";
  }}

  function toggleLangMenu(event) {{
    event.stopPropagation();
    const isOpen = !langMenu.classList.contains("hidden");
    if (isOpen) {{
      closeLangMenu();
    }} else {{
      updateLangMenuMaxHeight();
      langMenu.classList.remove("hidden");
      langDropdown.classList.add("is-open");
      langTrigger.classList.add("open");
      langTrigger.setAttribute("aria-expanded", "true");
    }}
  }}

  window.addEventListener("resize", () => {{
    if (!langMenu.classList.contains("hidden")) {{
      updateLangMenuMaxHeight();
    }}
  }});

  function chooseLanguage(l) {{
    selectLanguage(l);
    closeLangMenu();
  }}

  document.addEventListener("click", (event) => {{
    if (!langDropdown.contains(event.target)) {{
      closeLangMenu();
    }}
  }});

  const confirmOverlay = document.getElementById("confirm-overlay");
  const closeAppOverlay = document.getElementById("close-app-overlay");

  function respondCloseApp(close) {{
    closeAppOverlay.classList.add("hidden");
    send({{ type: "close_app_response", close }});
  }}

  function requestCancel() {{
    closeLangMenu();
    confirmOverlay.classList.remove("hidden");
  }}

  function dismissCancel() {{
    confirmOverlay.classList.add("hidden");
  }}

  document.addEventListener("keydown", (event) => {{
    if (event.key === "Escape") {{
      if (!confirmOverlay.classList.contains("hidden")) {{
        dismissCancel();
      }} else {{
        closeLangMenu();
      }}
    }}
  }});

  function selectLanguage(l) {{
    lang = Object.prototype.hasOwnProperty.call(LANG_LABELS, l) ? l : "en";
    document.documentElement.lang = lang;
    langTriggerLabel.textContent = LANG_LABELS[lang];
    for (const code of SUPPORTED_LANGS) {{
      const opt = document.getElementById(`lang-opt-${{code}}`);
      if (opt) {{
        opt.classList.toggle("active", lang === code);
      }}
    }}
    applyTranslations();
  }}

  function selectScope(s) {{
    scope = s;
    document.getElementById("opt-current").classList.toggle("selected", scope === "current");
    document.getElementById("opt-all").classList.toggle("selected", scope === "all");
    if (!customDirEdited) {{
      dirInput.value = defaultDirFor(scope);
    }}
    applyTranslations();
  }}

  function showInstallPage(page) {{
    currentPage = page;
    pageLang.classList.toggle("hidden", page !== 1);
    pageScope.classList.toggle("hidden", page !== 2);
    pageDir.classList.toggle("hidden", page !== 3);
    pageOptions.classList.toggle("hidden", page !== 4);
    pageUninstall.classList.add("hidden");
    btnBack.classList.toggle("hidden", page === 1);
    btnNext.classList.toggle("hidden", page === 4);
    btnInstall.classList.toggle("hidden", page !== 4);
    btnUninstall.classList.add("hidden");
    if (page === 3 && !dirInput.value.trim()) {{
      dirInput.value = defaultDirFor(scope);
    }}
    applyTranslations();
  }}

  function goNext() {{
    if (currentPage < 4) {{
      showInstallPage(currentPage + 1);
    }}
  }}

  function goBack() {{
    if (currentPage > 1) {{
      showInstallPage(currentPage - 1);
    }}
  }}

  function browseDir() {{
    send({{ type: "browse", current_dir: dirInput.value }});
  }}

  window.__setPickedDir = function(path) {{
    if (path) {{
      dirInput.value = path;
      customDirEdited = true;
    }}
  }};

  window.__enterProgressMode = function() {{
    closeLangMenu();
    dismissCancel();
    pageLang.classList.add("hidden");
    pageScope.classList.add("hidden");
    pageDir.classList.add("hidden");
    pageOptions.classList.add("hidden");
    pageUninstall.classList.add("hidden");
    if (footerEl) footerEl.classList.add("hidden");
    if (headerCloseBtn) headerCloseBtn.classList.add("hidden");
    const stages = I18N[lang].progressStages;
    progressLabel.textContent = MODE === "uninstall" ? stages.closingApp : stages.preparing;
    progressPct.textContent = "0%";
    progressFill.style.width = "0%";
    pageProgress.classList.remove("hidden");
  }};

  window.__setProgress = function(pct, stageKey) {{
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    progressFill.style.width = `${{clamped}}%`;
    progressPct.textContent = `${{clamped}}%`;
    const stages = I18N[lang].progressStages;
    if (stageKey === "confirm_close_app") {{
      progressLabel.textContent = stages.closingApp;
      closeAppOverlay.classList.remove("hidden");
    }} else {{
      closeAppOverlay.classList.add("hidden");
      progressLabel.textContent = (stages && stages[stageKey]) ? stages[stageKey] : stageKey;
    }}
  }};

  function confirmInstall() {{
    const dir = dirInput.value.trim() || defaultDirFor(scope);
    const desktop_shortcut = document.getElementById("chk-desktop").checked;
    const startmenu_shortcut = document.getElementById("chk-startmenu").checked;
    const run_app = document.getElementById("chk-run").checked;
    send({{
      type: "confirm",
      action: "install",
      scope,
      dir,
      language: lang,
      desktop_shortcut,
      startmenu_shortcut,
      run_app
    }});
  }}

  function confirmUninstall() {{
    send({{
      type: "confirm",
      action: "uninstall",
      scope,
      dir: DEFAULT_USER_DIR || DEFAULT_ALL_DIR,
      language: lang,
      desktop_shortcut: false,
      startmenu_shortcut: false,
      run_app: false
    }});
  }}

  function cancelSetup() {{
    send({{ type: "cancel" }});
  }}

  if (MODE === "uninstall") {{
    applyTranslations();
    pageUninstall.classList.remove("hidden");
    btnUninstall.classList.remove("hidden");
  }} else {{
    selectLanguage(lang);
    selectScope(scope);
    dirInput.value = defaultDirFor(scope);
    showInstallPage(1);
  }}
</script>
</body>
</html>
"##
    )
}

fn load_window_icon(bytes: &[u8]) -> Option<tao::window::Icon> {
    let mut decoder = png::Decoder::new(std::io::Cursor::new(bytes));
    decoder.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
    let mut reader = decoder.read_info().ok()?;
    let mut buf = vec![0; reader.output_buffer_size()?];
    let info = reader.next_frame(&mut buf).ok()?;
    let bytes = &buf[..info.buffer_size()];
    let rgba = match info.color_type {
        png::ColorType::Rgba => bytes.to_vec(),
        png::ColorType::Rgb => bytes
            .chunks_exact(3)
            .flat_map(|c| [c[0], c[1], c[2], 255])
            .collect(),
        png::ColorType::GrayscaleAlpha => bytes
            .chunks_exact(2)
            .flat_map(|c| [c[0], c[0], c[0], c[1]])
            .collect(),
        png::ColorType::Grayscale => bytes
            .iter()
            .flat_map(|&g| [g, g, g, 255])
            .collect(),
        _ => return None,
    };
    tao::window::Icon::from_rgba(rgba, info.width, info.height).ok()
}

fn main() {
    let cfg = parse_args();
    let title = if cfg.mode == "uninstall" {
        "Uninstall Markdown Viewer"
    } else {
        "Markdown Viewer Setup"
    };

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let ipc_proxy = event_loop.create_proxy();
    let progress_proxy = event_loop.create_proxy();

    let win_w = 560.0;
    let win_h = 350.0;

    let window_icon = load_window_icon(if cfg.mode == "uninstall" {
        UNINSTALLER_ICON_PNG
    } else {
        INSTALLER_ICON_PNG
    });

    let mut builder = WindowBuilder::new()
        .with_title(title)
        .with_window_icon(window_icon)
        .with_inner_size(LogicalSize::new(win_w, win_h))
        .with_min_inner_size(LogicalSize::new(420.0, 320.0))
        .with_decorations(false)
        .with_resizable(true)
        .with_minimizable(false)
        .with_maximizable(false)
        .with_visible(false);

    if let Some(monitor) = event_loop.primary_monitor() {
        let size = monitor.size();
        let scale = monitor.scale_factor();
        let screen_w = size.width as f64 / scale;
        let screen_h = size.height as f64 / scale;
        let x = ((screen_w - win_w) / 2.0).max(0.0);
        let y = ((screen_h - win_h) / 2.0).max(0.0);
        builder = builder.with_position(LogicalPosition::new(x, y));
    }

    let window = match builder.build(&event_loop) {
        Ok(w) => w,
        Err(_) => {
            write_response(&cfg.response_file, "fallback", "", "", "", false, false, false);
            process::exit(42);
        }
    };

    apply_dark_titlebar(&window);

    // Use caller-provided ACL-protected WebView2 user-data directory when launched
    // from NSIS; otherwise create a unique per-run temp directory and remove it on exit.
    let (wv2_data_dir, owned_wv2_data_dir) = if let Some(dir) = cfg.webview_data_dir.clone() {
        (dir, None)
    } else {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = env::temp_dir().join(format!("mv-installer-wv2-{}-{}", process::id(), nanos));
        if fs::create_dir(&dir).is_err() {
            write_response(
                &cfg.response_file,
                "fallback",
                "",
                "",
                "",
                false,
                false,
                false,
            );
            process::exit(42);
        }
        (dir.clone(), Some(dir))
    };
    let mut web_context = WebContext::new(Some(wv2_data_dir));
    let html = build_html(&cfg);

    let build_result = WebViewBuilder::new_with_web_context(&mut web_context)
        .with_html(html)
        .with_devtools(false)
        .with_ipc_handler(move |req| {
            let _ = ipc_proxy.send_event(UserEvent::Ipc(req.body().clone()));
        })
        .build(&window);

    let mut web_context = Some(web_context);
    let mut webview = match build_result {
        Ok(wv) => Some(wv),
        Err(_) => {
            web_context.take();
            if let Some(ref dir) = owned_wv2_data_dir {
                let _ = fs::remove_dir_all(dir);
            }
            write_response(
                &cfg.response_file,
                "fallback",
                "",
                "",
                "",
                false,
                false,
                false,
            );
            process::exit(42);
        }
    };

    window.set_visible(true);

    let response_file = cfg.response_file.clone();
    let progress_file = cfg.progress_file.clone();
    let parent_pid = cfg.parent_pid;
    let mut responded = false;
    let mut in_progress = false;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::LoopDestroyed => {
                webview.take();
                web_context.take();
                if let Some(ref dir) = owned_wv2_data_dir {
                    let _ = fs::remove_dir_all(dir);
                }
            }
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                if !in_progress {
                    if !responded {
                        write_response(&response_file, "cancel", "", "", "", false, false, false);
                    }
                    *control_flow = ControlFlow::Exit;
                }
            }
            Event::UserEvent(UserEvent::Progress(pct, stage_key)) => {
                if let Ok(stage_json) = serde_json::to_string(&stage_key) {
                    if let Some(ref wv) = webview {
                        let _ = wv.evaluate_script(&format!(
                            "window.__setProgress({}, {});",
                            pct, stage_json
                        ));
                    }
                }
            }
            Event::UserEvent(UserEvent::ProgressDone) => {
                *control_flow = ControlFlow::Exit;
            }
            Event::UserEvent(UserEvent::Ipc(raw)) => {
                if let Ok(msg) = serde_json::from_str::<IpcMessage>(&raw) {
                    match msg {
                        IpcMessage::Drag => {
                            let _ = window.drag_window();
                        }
                        IpcMessage::Browse { current_dir } => {
                            let mut dialog = rfd::FileDialog::new();
                            if !current_dir.is_empty() {
                                let p = PathBuf::from(&current_dir);
                                if p.exists() {
                                    dialog = dialog.set_directory(p);
                                } else if let Some(parent) = p.parent() {
                                    if parent.exists() {
                                        dialog = dialog.set_directory(parent);
                                    }
                                }
                            }
                            if let Some(folder) = dialog.pick_folder() {
                                let mut s = folder.to_string_lossy().to_string();
                                if !s.ends_with("Markdown Viewer") {
                                    s = folder
                                        .join("Markdown Viewer")
                                        .to_string_lossy()
                                        .to_string();
                                }
                                if let Ok(js_str) = serde_json::to_string(&s) {
                                    if let Some(ref wv) = webview {
                                        let _ = wv.evaluate_script(&format!(
                                            "window.__setPickedDir({});",
                                            js_str
                                        ));
                                    }
                                }
                            }
                        }
                        IpcMessage::Confirm {
                            action,
                            scope,
                            dir,
                            language,
                            desktop_shortcut,
                            startmenu_shortcut,
                            run_app,
                        } => {
                            if in_progress {
                                return;
                            }
                            responded = true;
                            write_response(
                                &response_file,
                                &action,
                                &scope,
                                &dir,
                                &language,
                                desktop_shortcut,
                                startmenu_shortcut,
                                run_app,
                            );
                            if let Some(progress_path) = progress_file.clone() {
                                in_progress = true;
                                if let Some(ref wv) = webview {
                                    let _ = wv.evaluate_script("window.__enterProgressMode();");
                                }
                                let proxy = progress_proxy.clone();
                                thread::spawn(move || {
                                    let mut last_content = String::new();
                                    loop {
                                        if let Ok(raw_progress) = fs::read_to_string(&progress_path) {
                                            let trimmed = raw_progress.trim();
                                            if !trimmed.is_empty() && trimmed != last_content {
                                                if let Some((pct_str, stage)) = trimmed.split_once('|') {
                                                    if let Ok(pct_val) = pct_str.trim().parse::<u8>() {
                                                        let pct = pct_val.min(100);
                                                        let stage_key = stage.trim().to_string();
                                                        last_content = trimmed.to_string();
                                                        let is_done = pct >= 100 || stage_key == "done";
                                                        let _ = proxy.send_event(UserEvent::Progress(pct, stage_key));
                                                        if is_done {
                                                            thread::sleep(Duration::from_millis(150));
                                                            let _ = proxy.send_event(UserEvent::ProgressDone);
                                                            break;
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                        if let Some(pid) = parent_pid {
                                            if is_parent_exited(pid) {
                                                let _ = proxy.send_event(UserEvent::ProgressDone);
                                                break;
                                            }
                                        }
                                        thread::sleep(Duration::from_millis(80));
                                    }
                                });
                            } else {
                                *control_flow = ControlFlow::Exit;
                            }
                        }
                        IpcMessage::Cancel => {
                            if !in_progress {
                                responded = true;
                                write_response(&response_file, "cancel", "", "", "", false, false, false);
                                *control_flow = ControlFlow::Exit;
                            }
                        }
                        IpcMessage::CloseAppResponse { close } => {
                            write_close_app_response(&progress_file, close);
                            if !close {
                                *control_flow = ControlFlow::Exit;
                            }
                        }
                    }
                }
            }
            _ => {}
        }
    });
}
