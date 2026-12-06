use std::fs;
use std::path::Path;
use std::process::Command;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use url::Url;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct FilePayload {
    pub path: String,
    pub name: String,
    pub content: String,
    pub dir: String,
}

#[derive(Debug, Default)]
pub struct InitialFiles(pub Mutex<Vec<String>>);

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
            lower.ends_with(".md")
                || lower.ends_with(".markdown")
                || Path::new(arg).is_file()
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

/// Validates that an external URL uses strictly `http`, `https`, or `mailto`.
pub fn validate_external_url(raw: &str) -> Result<Url, String> {
    let parsed = Url::parse(raw).map_err(|e| format!("Invalid URL: {e}"))?;
    match parsed.scheme() {
        "http" | "https" | "mailto" => Ok(parsed),
        scheme => Err(format!(
            "Unsupported URL scheme '{scheme}': only http, https, and mailto are allowed"
        )),
    }
}

#[tauri::command]
pub fn read_markdown_file(path: String) -> Result<FilePayload, String> {
    let file_path = Path::new(&path);
    let content = fs::read_to_string(file_path)
        .map_err(|e| format!("Failed to read file '{path}': {e}"))?;
    let name = file_path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();
    let dir = file_path
        .parent()
        .map(|p| p.to_string_lossy().into_owned())
        .unwrap_or_default();

    Ok(FilePayload {
        path,
        name,
        content,
        dir,
    })
}

#[tauri::command]
pub fn write_markdown_file(path: String, content: String) -> Result<(), String> {
    fs::write(&path, content).map_err(|e| format!("Failed to write file '{path}': {e}"))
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
    let spawn_result = Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", target])
        .spawn();

    #[cfg(target_os = "macos")]
    let spawn_result = Command::new("open").arg(target).spawn();

    #[cfg(all(unix, not(target_os = "macos")))]
    let spawn_result = build_xdg_open_command(target).spawn();

    spawn_result
        .map(|_| ())
        .map_err(|e| format!("Failed to open external URL '{target}': {e}"))
}

#[tauri::command]
pub fn reveal_in_folder(path: String) -> Result<(), String> {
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
    let spawn_result = Command::new("explorer")
        .arg(format!("/select,{trimmed}"))
        .spawn();

    #[cfg(target_os = "macos")]
    let spawn_result = Command::new("open").args(["-R", trimmed]).spawn();

    #[cfg(all(unix, not(target_os = "macos")))]
    let spawn_result = {
        let parent_dir = match target.parent() {
            Some(p) if !p.as_os_str().is_empty() => p,
            _ => Path::new("."),
        };
        let canonical_dir =
            fs::canonicalize(parent_dir).unwrap_or_else(|_| parent_dir.to_path_buf());
        build_xdg_open_command(&canonical_dir).spawn()
    };

    spawn_result
        .map(|_| ())
        .map_err(|e| format!("Failed to reveal '{trimmed}' in folder: {e}"))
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

    #[test]
    fn accepts_http_https_and_mailto_urls() {
        assert!(validate_external_url("https://example.com").is_ok());
        assert!(validate_external_url("http://example.com/docs?q=1").is_ok());
        assert!(validate_external_url("mailto:user@example.com").is_ok());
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
    fn read_and_write_markdown_file_round_trip() {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("system clock before unix epoch")
            .as_nanos();
        let file_name = format!("md-viewer-test-{nanos}.md");
        let temp_path = std::env::temp_dir().join(&file_name);
        let path_str = temp_path.to_string_lossy().into_owned();
        let expected_content = "# Hello\n\nRound-trip content.\n".to_string();

        write_markdown_file(path_str.clone(), expected_content.clone())
            .expect("write_markdown_file should succeed");

        let payload =
            read_markdown_file(path_str.clone()).expect("read_markdown_file should succeed");

        assert_eq!(payload.path, path_str);
        assert_eq!(payload.name, file_name);
        assert_eq!(payload.content, expected_content);
        assert_eq!(Path::new(&payload.dir), std::env::temp_dir().as_path());

        let _ = fs::remove_file(&temp_path);
    }

    #[test]
    fn collects_markdown_and_existing_files_from_cli_args() {
        let args = vec![
            "--flag",
            "notes.md",
            "README.MARKDOWN",
            "nonexistent.txt",
        ];
        let collected = collect_initial_files_from_args(args);
        assert_eq!(
            collected,
            vec!["notes.md".to_string(), "README.MARKDOWN".to_string()]
        );
    }

    #[test]
    fn reveal_in_folder_rejects_empty_and_missing_paths() {
        assert!(reveal_in_folder("".to_string()).is_err());
        assert!(reveal_in_folder("   ".to_string()).is_err());
        assert!(reveal_in_folder("Z:\\definitely-missing-dir-12345\\missing.md".to_string()).is_err());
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
