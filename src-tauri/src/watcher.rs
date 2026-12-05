use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, State};

/// Event name emitted to the frontend when a watched file changes on disk.
pub const FILE_CHANGED_EVENT: &str = "file-changed";

/// Minimum interval between consecutive emissions for the same file path.
const DEBOUNCE_WINDOW: Duration = Duration::from_millis(150);

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct FileChangedPayload {
    pub path: String,
}

/// Managed Tauri state for filesystem watching.
#[derive(Default)]
pub struct WatcherState {
    pub watcher: Mutex<Option<RecommendedWatcher>>,
    pub watched_paths: Arc<Mutex<HashMap<PathBuf, String>>>,
    last_emitted: Arc<Mutex<HashMap<PathBuf, Instant>>>,
}

impl WatcherState {
    pub fn new() -> Self {
        Self::default()
    }
}

fn normalize_path(path: &Path) -> PathBuf {
    std::fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf())
}

fn is_relevant_event_kind(kind: &EventKind) -> bool {
    matches!(kind, EventKind::Modify(_) | EventKind::Create(_))
}

fn should_emit_debounced(
    last_emitted: &mut HashMap<PathBuf, Instant>,
    key: &PathBuf,
    now: Instant,
    window: Duration,
) -> bool {
    if let Some(&prev) = last_emitted.get(key) {
        if now.saturating_duration_since(prev) < window {
            return false;
        }
    }
    last_emitted.insert(key.clone(), now);
    true
}

fn resolve_watched_match(
    watched: &HashMap<PathBuf, String>,
    event_path: &Path,
) -> Option<(PathBuf, String)> {
    if let Some(original) = watched.get(event_path) {
        return Some((event_path.to_path_buf(), original.clone()));
    }
    let normalized = normalize_path(event_path);
    if let Some(original) = watched.get(&normalized) {
        return Some((normalized, original.clone()));
    }
    None
}

fn handle_notify_event(
    app: &AppHandle,
    watched_paths: &Arc<Mutex<HashMap<PathBuf, String>>>,
    last_emitted: &Arc<Mutex<HashMap<PathBuf, Instant>>>,
    event: Event,
) {
    if !is_relevant_event_kind(&event.kind) {
        return;
    }

    let watched_snapshot = match watched_paths.lock() {
        Ok(guard) => guard.clone(),
        Err(_) => return,
    };

    if watched_snapshot.is_empty() {
        return;
    }

    let now = Instant::now();
    let mut seen_in_batch = HashSet::new();

    for event_path in &event.paths {
        let Some((matched_key, original_path)) =
            resolve_watched_match(&watched_snapshot, event_path)
        else {
            continue;
        };

        if !seen_in_batch.insert(matched_key.clone()) {
            continue;
        }

        let allow_emit = match last_emitted.lock() {
            Ok(mut guard) => should_emit_debounced(&mut guard, &matched_key, now, DEBOUNCE_WINDOW),
            Err(_) => false,
        };

        if allow_emit {
            let _ = app.emit(
                FILE_CHANGED_EVENT,
                FileChangedPayload {
                    path: original_path,
                },
            );
        }
    }
}

#[tauri::command]
pub fn watch_file(
    app: AppHandle,
    state: State<'_, WatcherState>,
    path: String,
) -> Result<(), String> {
    if path.trim().is_empty() {
        return Err("Cannot watch an empty file path".to_string());
    }

    let target_path = PathBuf::from(&path);
    let normalized_key = normalize_path(&target_path);

    let mut watcher_guard = state
        .watcher
        .lock()
        .map_err(|_| "Failed to acquire file watcher lock".to_string())?;

    if watcher_guard.is_none() {
        let app_handle = app.clone();
        let watched_ref = Arc::clone(&state.watched_paths);
        let emitted_ref = Arc::clone(&state.last_emitted);

        let watcher = notify::recommended_watcher(move |res: notify::Result<Event>| {
            if let Ok(event) = res {
                handle_notify_event(&app_handle, &watched_ref, &emitted_ref, event);
            }
        })
        .map_err(|e| format!("Failed to initialize file watcher: {e}"))?;

        *watcher_guard = Some(watcher);
    }

    {
        let mut watched_guard = state
            .watched_paths
            .lock()
            .map_err(|_| "Failed to acquire watched paths lock".to_string())?;

        if watched_guard.contains_key(&normalized_key) {
            return Ok(());
        }

        if let Some(watcher) = watcher_guard.as_mut() {
            watcher
                .watch(&normalized_key, RecursiveMode::NonRecursive)
                .map_err(|e| format!("Failed to watch file '{path}': {e}"))?;
        }

        watched_guard.insert(normalized_key, path);
    }

    Ok(())
}

#[tauri::command]
pub fn unwatch_file(state: State<'_, WatcherState>, path: String) -> Result<(), String> {
    if path.trim().is_empty() {
        return Ok(());
    }

    let target_path = PathBuf::from(&path);
    let normalized_key = normalize_path(&target_path);

    let removed_original = {
        let mut watched_guard = state
            .watched_paths
            .lock()
            .map_err(|_| "Failed to acquire watched paths lock".to_string())?;

        watched_guard
            .remove(&normalized_key)
            .or_else(|| watched_guard.remove(&target_path))
    };

    if let Ok(mut emitted_guard) = state.last_emitted.lock() {
        emitted_guard.remove(&normalized_key);
        emitted_guard.remove(&target_path);
    }

    let mut watcher_guard = state
        .watcher
        .lock()
        .map_err(|_| "Failed to acquire file watcher lock".to_string())?;

    if let Some(watcher) = watcher_guard.as_mut() {
        let unwatch_target = removed_original
            .as_deref()
            .map(PathBuf::from)
            .unwrap_or(target_path);
        let _ = watcher.unwatch(&unwatch_target);
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use notify::event::{CreateKind, ModifyKind, RemoveKind};

    #[test]
    fn recognizes_modify_and_create_events_only() {
        assert!(is_relevant_event_kind(&EventKind::Modify(ModifyKind::Any)));
        assert!(is_relevant_event_kind(&EventKind::Create(CreateKind::File)));
        assert!(!is_relevant_event_kind(&EventKind::Remove(RemoveKind::File)));
        assert!(!is_relevant_event_kind(&EventKind::Any));
    }

    #[test]
    fn debounces_rapid_events_for_same_path() {
        let mut last_emitted = HashMap::new();
        let path = PathBuf::from("notes.md");
        let t0 = Instant::now();

        assert!(should_emit_debounced(
            &mut last_emitted,
            &path,
            t0,
            DEBOUNCE_WINDOW
        ));
        assert!(!should_emit_debounced(
            &mut last_emitted,
            &path,
            t0 + Duration::from_millis(50),
            DEBOUNCE_WINDOW
        ));
        assert!(should_emit_debounced(
            &mut last_emitted,
            &path,
            t0 + Duration::from_millis(200),
            DEBOUNCE_WINDOW
        ));
    }

    #[test]
    fn resolves_watched_path_matches() {
        let mut watched = HashMap::new();
        let key = PathBuf::from("/docs/readme.md");
        watched.insert(key.clone(), "/docs/readme.md".to_string());

        let matched = resolve_watched_match(&watched, Path::new("/docs/readme.md"));
        assert_eq!(matched, Some((key, "/docs/readme.md".to_string())));

        let unmatched = resolve_watched_match(&watched, Path::new("/docs/other.md"));
        assert_eq!(unmatched, None);
    }
}
