pub mod commands;
pub mod watcher;

use std::sync::Mutex;

#[cfg(any(test, target_os = "linux"))]
const WEBKIT_DISABLE_DMABUF_RENDERER: &str = "WEBKIT_DISABLE_DMABUF_RENDERER";

/// Disables WebKitGTK's DMA-BUF renderer by default on Linux unless the user
/// has already explicitly set `WEBKIT_DISABLE_DMABUF_RENDERER`.
#[cfg(any(test, target_os = "linux"))]
fn apply_linux_webkit_env<G, S>(get_env: G, set_env: S)
where
    G: FnOnce(&str) -> Option<std::ffi::OsString>,
    S: FnOnce(&str, &str),
{
    if get_env(WEBKIT_DISABLE_DMABUF_RENDERER).is_none() {
        set_env(WEBKIT_DISABLE_DMABUF_RENDERER, "1");
    }
}

#[cfg(target_os = "linux")]
fn configure_linux_webkit_env() {
    apply_linux_webkit_env(
        |key| std::env::var_os(key),
        |key, value| std::env::set_var(key, value),
    );
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    configure_linux_webkit_env();

    let initial = commands::collect_initial_files_from_args(std::env::args().skip(1));

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(commands::InitialFiles(Mutex::new(initial)))
        .manage(watcher::WatcherState::default())
        .invoke_handler(tauri::generate_handler![
            commands::read_markdown_file,
            commands::write_markdown_file,
            commands::get_initial_files,
            commands::open_external_url,
            commands::reveal_in_folder,
            commands::is_self_updatable,
            commands::get_installed_language,
            watcher::watch_file,
            watcher::unwatch_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use std::ffi::OsString;

    use super::{apply_linux_webkit_env, WEBKIT_DISABLE_DMABUF_RENDERER};

    #[test]
    fn sets_webkit_disable_dmabuf_renderer_when_unset() {
        let mut requested_key = None;
        let mut applied = None;

        apply_linux_webkit_env(
            |key| {
                requested_key = Some(key.to_string());
                None
            },
            |key, value| {
                applied = Some((key.to_string(), value.to_string()));
            },
        );

        assert_eq!(
            requested_key.as_deref(),
            Some(WEBKIT_DISABLE_DMABUF_RENDERER)
        );
        assert_eq!(
            applied,
            Some((WEBKIT_DISABLE_DMABUF_RENDERER.to_string(), "1".to_string()))
        );
    }

    #[test]
    fn preserves_existing_webkit_disable_dmabuf_renderer_values() {
        for existing in ["0", "1", ""] {
            let mut applied = None;

            apply_linux_webkit_env(
                |_| Some(OsString::from(existing)),
                |key, value| {
                    applied = Some((key.to_string(), value.to_string()));
                },
            );

            assert_eq!(
                applied, None,
                "existing value {existing:?} must not be overwritten"
            );
        }
    }
}
