use std::fs;
use std::path::{Path, PathBuf};
#[cfg(any(test, unix))]
use std::process::Command;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::Manager;
use url::Url;

pub const MAX_MARKDOWN_FILE_BYTES: u64 = 50 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct FilePayload {
    pub path: String,
    pub name: String,
    pub content: String,
    pub dir: String,
}

#[derive(Debug, Default)]
pub struct InitialFiles(pub Mutex<Vec<String>>);

/// Returns true if `path` has a Markdown file extension (`.md` or `.markdown`, ASCII case-insensitive).
pub fn is_allowed_markdown_ext(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| ext.eq_ignore_ascii_case("md") || ext.eq_ignore_ascii_case("markdown"))
}

/// Returns true if `path` has an allowed write extension (`.md`, `.markdown`, `.html`, or `.htm`, ASCII case-insensitive).
pub fn is_allowed_write_ext(path: &Path) -> bool {
    is_allowed_markdown_ext(path)
        || path
            .extension()
            .and_then(|ext| ext.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case("html") || ext.eq_ignore_ascii_case("htm"))
}

/// Returns true if a Windows file name contains characters disallowed for file paths,
/// such as `:` which can address NTFS Alternate Data Streams (e.g. `payload.exe:stream.md`).
#[cfg(any(test, target_os = "windows"))]
fn has_disallowed_windows_filename_chars(file_name: &std::ffi::OsStr) -> bool {
    file_name.to_string_lossy().contains(':')
}

/// Validates that `path` is a safe, readable file within the size limit and either has an
/// allowed Markdown extension or matches a canonicalized CLI initial file.
pub fn validate_read_path(path: &str, initial_files: &[String]) -> Result<PathBuf, String> {
    if path.is_empty() {
        return Err("File path cannot be empty".to_string());
    }
    if path.contains('\0') {
        return Err("File path cannot contain null bytes".to_string());
    }

    let raw_path = Path::new(path);
    #[cfg(target_os = "windows")]
    if raw_path
        .file_name()
        .is_some_and(has_disallowed_windows_filename_chars)
    {
        return Err(format!(
            "File path '{path}' contains disallowed characters in file name"
        ));
    }

    let canonical =
        fs::canonicalize(raw_path).map_err(|e| format!("Failed to resolve file '{path}': {e}"))?;
    #[cfg(target_os = "windows")]
    if canonical
        .file_name()
        .is_some_and(has_disallowed_windows_filename_chars)
    {
        return Err(format!(
            "File path '{path}' contains disallowed characters in file name"
        ));
    }
    let metadata =
        fs::metadata(&canonical).map_err(|e| format!("Failed to inspect file '{path}': {e}"))?;

    if !metadata.is_file() {
        return Err(format!("Path '{path}' is not a regular file"));
    }
    if metadata.len() > MAX_MARKDOWN_FILE_BYTES {
        return Err(format!(
            "File '{path}' exceeds maximum allowed size of {MAX_MARKDOWN_FILE_BYTES} bytes"
        ));
    }

    if is_allowed_markdown_ext(&canonical) {
        return Ok(canonical);
    }

    let is_initial = initial_files
        .iter()
        .filter_map(|entry| fs::canonicalize(entry).ok())
        .any(|allowed| allowed == canonical);
    if is_initial {
        return Ok(canonical);
    }

    Err(format!(
        "Reading file '{path}' is not allowed: only .md and .markdown files are supported"
    ))
}

/// Validates that `path` has an allowed write extension, a valid file name, an existing parent
/// directory, and if it already exists (including via symlink), resolves to a regular file
/// whose canonical target also has an allowed write extension.
pub fn validate_write_path(path: &str) -> Result<PathBuf, String> {
    if path.is_empty() {
        return Err("File path cannot be empty".to_string());
    }
    if path.contains('\0') {
        return Err("File path cannot contain null bytes".to_string());
    }

    let raw_path = Path::new(path);
    if !is_allowed_write_ext(raw_path) {
        return Err(format!(
            "Writing file '{path}' is not allowed: only .md, .markdown, .html, and .htm files are supported"
        ));
    }

    let file_name = raw_path
        .file_name()
        .filter(|name| !name.is_empty())
        .ok_or_else(|| format!("Invalid file path '{path}': missing file name"))?;

    #[cfg(target_os = "windows")]
    if has_disallowed_windows_filename_chars(file_name) {
        return Err(format!(
            "Invalid file path '{path}': file name contains disallowed characters"
        ));
    }

    let parent = match raw_path.parent() {
        Some(p) if !p.as_os_str().is_empty() => p,
        _ => Path::new("."),
    };
    let canonical_parent = fs::canonicalize(parent)
        .map_err(|e| format!("Failed to resolve parent directory for '{path}': {e}"))?;
    if !canonical_parent.is_dir() {
        return Err(format!("Parent path for '{path}' is not a directory"));
    }

    let candidate = canonical_parent.join(file_name);
    if fs::symlink_metadata(&candidate).is_ok() {
        let canonical_target = fs::canonicalize(&candidate)
            .map_err(|e| format!("Failed to resolve target file '{path}': {e}"))?;
        let target_meta = fs::metadata(&canonical_target)
            .map_err(|e| format!("Failed to inspect target file '{path}': {e}"))?;
        if !target_meta.is_file() {
            return Err(format!(
                "Cannot write to '{path}': target is not a regular file"
            ));
        }
        #[cfg(target_os = "windows")]
        if canonical_target
            .file_name()
            .is_some_and(has_disallowed_windows_filename_chars)
        {
            return Err(format!(
                "Invalid file path '{path}': resolved target file name contains disallowed characters"
            ));
        }
        if !is_allowed_write_ext(&canonical_target) {
            return Err(format!(
                "Writing file '{path}' is not allowed: resolved target does not have an allowed extension"
            ));
        }
        return Ok(canonical_target);
    }

    Ok(candidate)
}

fn normalize_scope_dir(path: &Path) -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        PathBuf::from(strip_windows_verbatim_prefix(&path.to_string_lossy()))
    }
    #[cfg(not(target_os = "windows"))]
    {
        path.to_path_buf()
    }
}

/// Pure helper for reading a validated Markdown file and returning its payload plus parent
/// directory for asset scope registration.
pub fn read_markdown_file_inner(
    path: String,
    initial_files: &[String],
) -> Result<(FilePayload, Option<PathBuf>), String> {
    let validated = validate_read_path(&path, initial_files)?;
    let content =
        fs::read_to_string(&validated).map_err(|e| format!("Failed to read file '{path}': {e}"))?;
    let file_path = Path::new(&path);
    let name = file_path
        .file_name()
        .or_else(|| validated.file_name())
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    let scope_dir = validated.parent().map(normalize_scope_dir);
    let dir = file_path
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .map(|p| p.to_string_lossy().into_owned())
        .or_else(|| scope_dir.as_ref().map(|p| p.to_string_lossy().into_owned()))
        .unwrap_or_default();

    Ok((
        FilePayload {
            path,
            name,
            content,
            dir,
        },
        scope_dir,
    ))
}

/// Pure helper for writing a validated Markdown/HTML file and returning its parent directory
/// for asset scope registration.
pub fn write_markdown_file_inner(path: &str, content: &str) -> Result<Option<PathBuf>, String> {
    let validated = validate_write_path(path)?;
    fs::write(&validated, content).map_err(|e| format!("Failed to write file '{path}': {e}"))?;
    Ok(validated.parent().map(normalize_scope_dir))
}

/// Filters CLI arguments for Markdown files (`.md` / `.markdown`) or existing files on disk.
pub fn collect_initial_files_from_args<I, S>(args: I) -> Vec<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    args.into_iter()
        .map(|arg| arg.as_ref().to_string())
        .filter(|arg| {
            if arg.is_empty() || arg.starts_with('-') {
                return false;
            }
            let lower = arg.to_ascii_lowercase();
            lower.ends_with(".md") || lower.ends_with(".markdown") || Path::new(arg).is_file()
        })
        .collect()
}

/// Builds an `xdg-open` command with `LD_LIBRARY_PATH` and `LD_PRELOAD` stripped
/// so AppImage/bundled library paths and preload hooks do not leak into child processes.
#[cfg(any(test, all(unix, not(target_os = "macos"))))]
fn build_xdg_open_command<S: AsRef<std::ffi::OsStr>>(target: S) -> Command {
    let mut cmd = Command::new("xdg-open");
    cmd.env_remove("LD_LIBRARY_PATH")
        .env_remove("LD_PRELOAD")
        .arg(target);
    cmd
}

fn contains_forbidden_url_char(s: &str) -> bool {
    s.chars().any(|c| {
        c.is_ascii_control() || c.is_ascii_whitespace() || matches!(c, '"' | '\'' | '`' | '\\')
    })
}

/// Validates that an external URL uses strictly `http`, `https`, or `mailto`
/// and does not contain shell/argument-injection characters.
pub fn validate_external_url(raw: &str) -> Result<Url, String> {
    let parsed = Url::parse(raw).map_err(|e| format!("Invalid URL: {e}"))?;
    match parsed.scheme() {
        "http" | "https" | "mailto" => {}
        scheme => {
            return Err(format!(
                "Unsupported URL scheme '{scheme}': only http, https, and mailto are allowed"
            ))
        }
    }

    if contains_forbidden_url_char(raw) || contains_forbidden_url_char(parsed.as_str()) {
        return Err("URL contains disallowed control, whitespace, or quote characters".to_string());
    }

    Ok(parsed)
}

#[cfg(target_os = "windows")]
struct ComGuard {
    should_uninit: bool,
}

#[cfg(target_os = "windows")]
impl ComGuard {
    fn init_sta() -> Result<Self, i32> {
        use std::ffi::c_void;
        use std::ptr;

        #[link(name = "ole32")]
        extern "system" {
            fn CoInitializeEx(pv_reserved: *mut c_void, dw_co_init: u32) -> i32;
        }

        const COINIT_APARTMENTTHREADED: u32 = 0x2;
        const COINIT_DISABLE_OLE1DDE: u32 = 0x4;
        const S_OK: i32 = 0;
        const S_FALSE: i32 = 1;
        const RPC_E_CHANGED_MODE: i32 = 0x80010106u32 as i32;

        let hr = unsafe {
            CoInitializeEx(
                ptr::null_mut(),
                COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE,
            )
        };
        if hr == S_OK || hr == S_FALSE {
            Ok(Self {
                should_uninit: true,
            })
        } else if hr == RPC_E_CHANGED_MODE {
            Ok(Self {
                should_uninit: false,
            })
        } else {
            Err(hr)
        }
    }
}

#[cfg(target_os = "windows")]
impl Drop for ComGuard {
    fn drop(&mut self) {
        if self.should_uninit {
            #[link(name = "ole32")]
            extern "system" {
                fn CoUninitialize();
            }
            unsafe {
                CoUninitialize();
            }
        }
    }
}

#[cfg(target_os = "windows")]
fn open_url_windows(target: &str) -> Result<(), String> {
    use std::ffi::c_void;
    use std::ptr;

    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: *mut c_void,
            lp_operation: *const u16,
            lp_file: *const u16,
            lp_parameters: *const u16,
            lp_directory: *const u16,
            n_show_cmd: i32,
        ) -> isize;
    }

    const SW_SHOWNORMAL: i32 = 1;
    let operation: Vec<u16> = "open\0".encode_utf16().collect();
    let file: Vec<u16> = target.encode_utf16().chain(std::iter::once(0)).collect();

    let _com = ComGuard::init_sta().map_err(|hr| {
        format!(
            "Failed to initialize COM for opening '{target}': HRESULT 0x{:08x}",
            hr as u32
        )
    })?;

    let result = unsafe {
        ShellExecuteW(
            ptr::null_mut(),
            operation.as_ptr(),
            file.as_ptr(),
            ptr::null(),
            ptr::null(),
            SW_SHOWNORMAL,
        )
    };

    if result > 32 {
        Ok(())
    } else {
        Err(format!(
            "Failed to open external URL '{target}': ShellExecuteW returned {result}"
        ))
    }
}

#[cfg(any(test, target_os = "windows"))]
fn strip_windows_verbatim_prefix(path: &str) -> String {
    if let Some(unc_rest) = path.strip_prefix(r"\\?\UNC\") {
        format!(r"\\{unc_rest}")
    } else if let Some(rest) = path.strip_prefix(r"\\?\") {
        rest.to_string()
    } else {
        path.to_string()
    }
}

#[cfg(target_os = "windows")]
fn reveal_in_folder_windows(target: &Path) -> Result<(), String> {
    use std::ffi::c_void;
    use std::ptr;

    #[link(name = "shell32")]
    extern "system" {
        fn ILCreateFromPathW(psz_path: *const u16) -> *mut c_void;
        fn SHOpenFolderAndSelectItems(
            pidl_folder: *const c_void,
            cidl: u32,
            apidl: *const *const c_void,
            dw_flags: u32,
        ) -> i32;
        fn ILFree(pidl: *mut c_void);
    }

    let canonical = fs::canonicalize(target)
        .or_else(|_| {
            target
                .parent()
                .ok_or_else(|| {
                    std::io::Error::new(std::io::ErrorKind::NotFound, "missing parent directory")
                })
                .and_then(fs::canonicalize)
        })
        .map_err(|e| format!("Failed to resolve path '{}': {e}", target.display()))?;

    let display_path = strip_windows_verbatim_prefix(&canonical.to_string_lossy());
    let wide_path: Vec<u16> = display_path
        .encode_utf16()
        .chain(std::iter::once(0))
        .collect();

    let _com = ComGuard::init_sta().map_err(|hr| {
        format!(
            "Failed to initialize COM for revealing '{}': HRESULT 0x{:08x}",
            target.display(),
            hr as u32
        )
    })?;

    unsafe {
        let pidl = ILCreateFromPathW(wide_path.as_ptr());
        if pidl.is_null() {
            Err(format!(
                "Failed to create shell item ID list for '{}'",
                target.display()
            ))
        } else {
            let hr = SHOpenFolderAndSelectItems(pidl, 0, ptr::null(), 0);
            ILFree(pidl);
            if hr >= 0 {
                Ok(())
            } else {
                Err(format!(
                    "Failed to reveal '{}' in folder: HRESULT 0x{:08x}",
                    target.display(),
                    hr as u32
                ))
            }
        }
    }
}

#[tauri::command]
pub fn read_markdown_file(
    app: tauri::AppHandle,
    state: tauri::State<'_, InitialFiles>,
    path: String,
) -> Result<FilePayload, String> {
    let initial_files = state
        .0
        .lock()
        .map(|files| files.clone())
        .unwrap_or_default();
    let (payload, scope_dir) = read_markdown_file_inner(path, &initial_files)?;
    if let Some(parent_dir) = scope_dir {
        let _ = app.asset_protocol_scope().allow_directory(parent_dir, true);
    }
    Ok(payload)
}

#[tauri::command]
pub fn write_markdown_file(
    app: tauri::AppHandle,
    path: String,
    content: String,
) -> Result<(), String> {
    let scope_dir = write_markdown_file_inner(&path, &content)?;
    if let Some(parent_dir) = scope_dir {
        let _ = app.asset_protocol_scope().allow_directory(parent_dir, true);
    }
    Ok(())
}

#[tauri::command]
pub fn get_initial_files(state: tauri::State<'_, InitialFiles>) -> Vec<String> {
    state
        .0
        .lock()
        .map(|files| files.clone())
        .unwrap_or_default()
}

#[tauri::command]
pub fn open_external_url(url: String) -> Result<(), String> {
    let validated = validate_external_url(&url)?;
    let target = validated.as_str();

    #[cfg(target_os = "windows")]
    {
        open_url_windows(target)
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(target)
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("Failed to open external URL '{target}': {e}"))
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        build_xdg_open_command(target)
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("Failed to open external URL '{target}': {e}"))
    }
}

#[tauri::command]
pub fn reveal_in_folder(path: String) -> Result<(), String> {
    if path.contains('\0') {
        return Err("Path cannot contain null bytes".to_string());
    }

    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("Path cannot be empty".to_string());
    }

    let target = Path::new(trimmed);
    let exists = target.exists() || target.parent().is_some_and(|parent| parent.exists());
    if !exists {
        return Err(format!("Path '{trimmed}' does not exist"));
    }

    #[cfg(target_os = "windows")]
    {
        reveal_in_folder_windows(target)
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .args(["-R", "--", trimmed])
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("Failed to reveal '{trimmed}' in folder: {e}"))
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let parent_dir = match target.parent() {
            Some(p) if !p.as_os_str().is_empty() => p,
            _ => Path::new("."),
        };
        let canonical_dir =
            fs::canonicalize(parent_dir).unwrap_or_else(|_| parent_dir.to_path_buf());
        build_xdg_open_command(&canonical_dir)
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("Failed to reveal '{trimmed}' in folder: {e}"))
    }
}

#[tauri::command]
pub fn is_self_updatable() -> bool {
    cfg!(not(target_os = "linux")) || std::env::var_os("APPIMAGE").is_some()
}

pub fn parse_installed_language(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    match trimmed {
        "en" | "fr" | "de" | "es" | "pl" | "it" | "pt" | "nl" => Some(trimmed.to_string()),
        _ => None,
    }
}

#[tauri::command]
pub fn get_installed_language() -> Option<String> {
    #[cfg(target_os = "windows")]
    {
        let sub_path = Path::new("com.galactl.markdownviewer").join("install-language.txt");
        if let Some(local_app_data) = std::env::var_os("LOCALAPPDATA") {
            let p = Path::new(&local_app_data).join(&sub_path);
            if let Ok(content) = fs::read_to_string(p) {
                if let Some(lang) = parse_installed_language(&content) {
                    return Some(lang);
                }
            }
        }
        if let Some(program_data) = std::env::var_os("ProgramData") {
            let p = Path::new(&program_data).join(&sub_path);
            if let Ok(content) = fs::read_to_string(p) {
                if let Some(lang) = parse_installed_language(&content) {
                    return Some(lang);
                }
            }
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn unique_temp_dir(prefix: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("system clock before unix epoch")
            .as_nanos();
        let dir =
            std::env::temp_dir().join(format!("md-viewer-{prefix}-{}-{nanos}", std::process::id()));
        fs::create_dir_all(&dir).expect("create temp test dir");
        dir
    }

    #[test]
    fn accepts_http_https_and_mailto_urls() {
        assert!(validate_external_url("https://example.com").is_ok());
        assert!(validate_external_url("https://example.com/a?b=1").is_ok());
        assert!(validate_external_url("http://example.com/docs?q=1").is_ok());
        assert!(validate_external_url("mailto:user@example.com").is_ok());
        assert!(validate_external_url("mailto:user@example.com?subject=Hello%20World").is_ok());
    }

    #[test]
    fn rejects_disallowed_url_schemes() {
        assert!(validate_external_url("javascript:alert(1)").is_err());
        assert!(validate_external_url("file:///etc/passwd").is_err());
        assert!(validate_external_url("data:text/html,<script>alert(1)</script>").is_err());
        assert!(open_external_url("javascript:alert(1)".to_string()).is_err());
        assert!(open_external_url("file:///etc/passwd".to_string()).is_err());
    }

    #[test]
    fn rejects_injection_characters_in_external_urls() {
        assert!(validate_external_url(r#"mailto:a@b.com" --arg"#).is_err());
        assert!(validate_external_url("mailto:a@b.com test").is_err());
        assert!(validate_external_url("mailto:a@b.com'foo").is_err());
        assert!(validate_external_url("mailto:a@b.com`id`").is_err());
        assert!(validate_external_url(r"mailto:a@b.com\foo").is_err());
        assert!(validate_external_url("mailto:a@b.com\n").is_err());
        assert!(validate_external_url("mailto:a@b.com\x07").is_err());
        assert!(validate_external_url("https://example.com/a\"b").is_err());
        assert!(validate_external_url("https://example.com/a'b").is_err());
        assert!(validate_external_url("https://example.com/a`b").is_err());
        assert!(validate_external_url(r"https://example.com/a\b").is_err());
        assert!(validate_external_url("https://example.com/\t").is_err());
    }

    #[test]
    fn read_and_write_markdown_file_round_trip() {
        let temp_dir = unique_temp_dir("roundtrip");
        let file_name = "notes.md".to_string();
        let temp_path = temp_dir.join(&file_name);
        let path_str = temp_path.to_string_lossy().into_owned();
        let expected_content = "# Hello\n\nRound-trip content.\n".to_string();

        let write_scope = write_markdown_file_inner(&path_str, &expected_content)
            .expect("write_markdown_file_inner should succeed");
        assert!(write_scope.is_some());

        let (payload, read_scope) = read_markdown_file_inner(path_str.clone(), &[])
            .expect("read_markdown_file_inner should succeed");
        assert!(read_scope.is_some());

        assert_eq!(payload.path, path_str);
        assert_eq!(payload.name, file_name);
        assert_eq!(payload.content, expected_content);
        assert_eq!(Path::new(&payload.dir), temp_dir.as_path());

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn validate_read_path_enforces_extensions_initial_files_and_null_bytes() {
        let temp_dir = unique_temp_dir("read-guard");
        let md_path = temp_dir.join("doc.md");
        let markdown_path = temp_dir.join("README.MARKDOWN");
        let bashrc_path = temp_dir.join(".bashrc");
        let exe_path = temp_dir.join("app.exe");
        let sh_path = temp_dir.join("script.sh");
        let txt_path = temp_dir.join("cli-note.txt");

        for file in [
            &md_path,
            &markdown_path,
            &bashrc_path,
            &exe_path,
            &sh_path,
            &txt_path,
        ] {
            fs::write(file, "content").expect("seed test file");
        }

        assert!(validate_read_path(&md_path.to_string_lossy(), &[]).is_ok());
        assert!(validate_read_path(&markdown_path.to_string_lossy(), &[]).is_ok());

        assert!(validate_read_path(&bashrc_path.to_string_lossy(), &[]).is_err());
        assert!(validate_read_path(&exe_path.to_string_lossy(), &[]).is_err());
        assert!(validate_read_path(&sh_path.to_string_lossy(), &[]).is_err());
        assert!(validate_read_path(&txt_path.to_string_lossy(), &[]).is_err());

        // CLI InitialFiles explicitly allows non-.md files passed at startup.
        let initial = vec![txt_path.to_string_lossy().into_owned()];
        assert!(validate_read_path(&txt_path.to_string_lossy(), &initial).is_ok());

        // Empty, null bytes, and directories are rejected.
        assert!(validate_read_path("", &[]).is_err());
        assert!(validate_read_path("notes.md\0.txt", &[]).is_err());
        assert!(validate_read_path(&temp_dir.to_string_lossy(), &[]).is_err());

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn validate_write_path_enforces_extensions_and_null_bytes() {
        let temp_dir = unique_temp_dir("write-guard");

        assert!(validate_write_path(&temp_dir.join("out.md").to_string_lossy()).is_ok());
        assert!(validate_write_path(&temp_dir.join("out.MARKDOWN").to_string_lossy()).is_ok());
        assert!(validate_write_path(&temp_dir.join("export.html").to_string_lossy()).is_ok());
        assert!(validate_write_path(&temp_dir.join("export.HTM").to_string_lossy()).is_ok());

        assert!(validate_write_path(&temp_dir.join(".bashrc").to_string_lossy()).is_err());
        assert!(validate_write_path(&temp_dir.join("payload.exe").to_string_lossy()).is_err());
        assert!(validate_write_path(&temp_dir.join("payload.sh").to_string_lossy()).is_err());
        assert!(validate_write_path("").is_err());
        assert!(validate_write_path(&format!("{}/out.md\0", temp_dir.display())).is_err());

        // Existing directory with allowed extension is rejected.
        let dir_md = temp_dir.join("folder.md");
        fs::create_dir(&dir_md).expect("create dir named folder.md");
        assert!(validate_write_path(&dir_md.to_string_lossy()).is_err());

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn validate_read_path_rejects_files_exceeding_max_size() {
        let temp_dir = unique_temp_dir("max-size");
        let big_md = temp_dir.join("oversized.md");
        fs::File::create(&big_md)
            .expect("create sparse test file")
            .set_len(MAX_MARKDOWN_FILE_BYTES + 1)
            .expect("set sparse file length");

        let err = validate_read_path(&big_md.to_string_lossy(), &[])
            .expect_err("file exceeding MAX_MARKDOWN_FILE_BYTES should be rejected");
        assert!(err.contains("exceeds maximum allowed size"));

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn detects_disallowed_windows_ads_filename_chars() {
        use std::ffi::OsStr;

        assert!(has_disallowed_windows_filename_chars(OsStr::new(
            "payload.exe:stream.md"
        )));
        assert!(has_disallowed_windows_filename_chars(OsStr::new(
            "notes.md:$DATA"
        )));
        assert!(!has_disallowed_windows_filename_chars(OsStr::new(
            "notes.md"
        )));
        assert!(!has_disallowed_windows_filename_chars(OsStr::new(
            "README.MARKDOWN"
        )));
    }

    #[cfg(unix)]
    #[test]
    fn rejects_symlinks_pointing_to_disallowed_extensions() {
        use std::os::unix::fs::symlink;

        let temp_dir = unique_temp_dir("symlink-guard");
        let target_sh = temp_dir.join("target.sh");
        let target_bashrc = temp_dir.join(".bashrc");
        fs::write(&target_sh, "#!/bin/sh\n").expect("seed target.sh");
        fs::write(&target_bashrc, "# bashrc\n").expect("seed .bashrc");

        let link_to_sh = temp_dir.join("disguised.md");
        let link_to_bashrc = temp_dir.join("export.html");
        symlink(&target_sh, &link_to_sh).expect("create symlink to .sh");
        symlink(&target_bashrc, &link_to_bashrc).expect("create symlink to .bashrc");

        assert!(validate_read_path(&link_to_sh.to_string_lossy(), &[]).is_err());
        assert!(validate_write_path(&link_to_sh.to_string_lossy()).is_err());
        assert!(validate_write_path(&link_to_bashrc.to_string_lossy()).is_err());

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn collects_markdown_and_existing_files_from_cli_args() {
        let args = vec!["--flag", "notes.md", "README.MARKDOWN", "nonexistent.txt"];
        let collected = collect_initial_files_from_args(args);
        assert_eq!(
            collected,
            vec!["notes.md".to_string(), "README.MARKDOWN".to_string()]
        );
    }

    #[test]
    fn reveal_in_folder_rejects_empty_null_and_missing_paths() {
        assert!(reveal_in_folder("".to_string()).is_err());
        assert!(reveal_in_folder("   ".to_string()).is_err());
        assert!(reveal_in_folder("notes.md\0extra".to_string()).is_err());
        assert!(
            reveal_in_folder("Z:\\definitely-missing-dir-12345\\missing.md".to_string()).is_err()
        );
    }

    #[test]
    fn strips_windows_verbatim_prefixes() {
        assert_eq!(
            strip_windows_verbatim_prefix(r"\\?\C:\Users\alice\notes.md"),
            r"C:\Users\alice\notes.md"
        );
        assert_eq!(
            strip_windows_verbatim_prefix(r"\\?\UNC\server\share\notes.md"),
            r"\\server\share\notes.md"
        );
        assert_eq!(
            strip_windows_verbatim_prefix(r"C:\Users\alice\notes.md"),
            r"C:\Users\alice\notes.md"
        );
    }

    #[test]
    fn is_self_updatable_matches_platform_and_appimage_env() {
        #[cfg(not(target_os = "linux"))]
        assert!(is_self_updatable());

        #[cfg(target_os = "linux")]
        assert_eq!(is_self_updatable(), std::env::var_os("APPIMAGE").is_some());
    }

    #[test]
    fn xdg_open_command_strips_ld_library_path_and_ld_preload() {
        let cmd = build_xdg_open_command("https://example.com");
        let envs: Vec<_> = cmd.get_envs().collect();
        assert!(envs
            .iter()
            .any(|(k, v)| *k == "LD_LIBRARY_PATH" && v.is_none()));
        assert!(envs.iter().any(|(k, v)| *k == "LD_PRELOAD" && v.is_none()));
    }

    #[test]
    fn parse_installed_language_accepts_supported_european_languages() {
        for code in ["en", "fr", "de", "es", "pl", "it", "pt", "nl"] {
            assert_eq!(parse_installed_language(code), Some(code.to_string()));
            assert_eq!(
                parse_installed_language(&format!("  {code}\r\n")),
                Some(code.to_string())
            );
        }
        assert_eq!(parse_installed_language("ja"), None);
        assert_eq!(parse_installed_language("zh"), None);
        assert_eq!(parse_installed_language(""), None);
        assert_eq!(parse_installed_language("   "), None);
    }
}
