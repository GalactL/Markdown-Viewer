import { invoke } from "@tauri-apps/api/core";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";

export const SKIPPED_UPDATE_VERSION_STORAGE_KEY =
  "md-viewer:skipped-update-version";

export const LATEST_RELEASE_URL =
  "https://github.com/GalactL/Markdown-Viewer/releases/latest";

export const STARTUP_UPDATE_CHECK_DELAY_MS = 2500;

export interface AvailableUpdate {
  version: string;
  body?: string;
  isSelfUpdatable: boolean;
  install: () => Promise<void>;
  downloadManually: () => Promise<void>;
}

export type UpdateCheckResult =
  | { status: "available"; update: AvailableUpdate }
  | { status: "up-to-date" }
  | { status: "skipped"; version: string }
  | { status: "unavailable" }
  | { status: "error"; message: string };

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function formatUpdateVersion(version: string): string {
  const trimmed = version.trim();
  if (!trimmed) {
    return "";
  }
  return trimmed.startsWith("v") || trimmed.startsWith("V")
    ? `v${trimmed.slice(1)}`
    : `v${trimmed}`;
}

function getStorage(): Storage | null {
  try {
    if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
      return globalThis.localStorage ?? null;
    }
  } catch {
    // Ignore restricted storage access
  }
  return null;
}

export function getSkippedUpdateVersion(): string | null {
  const storage = getStorage();
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(SKIPPED_UPDATE_VERSION_STORAGE_KEY);
    const trimmed = raw?.trim() ?? "";
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

export function setSkippedUpdateVersion(version: string): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }
  const trimmed = version.trim();
  if (!trimmed) {
    return;
  }
  try {
    storage.setItem(SKIPPED_UPDATE_VERSION_STORAGE_KEY, trimmed);
  } catch {
    // Ignore storage quota or restricted environment errors
  }
}

export function clearSkippedUpdateVersion(): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(SKIPPED_UPDATE_VERSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function isVersionSkipped(version: string): boolean {
  const skipped = getSkippedUpdateVersion();
  return skipped !== null && skipped === version.trim();
}

export async function queryIsSelfUpdatable(): Promise<boolean> {
  if (!isTauriRuntime()) {
    return false;
  }
  try {
    return Boolean(await invoke<boolean>("is_self_updatable"));
  } catch {
    return false;
  }
}

export async function openLatestReleasePage(): Promise<void> {
  if (isTauriRuntime()) {
    await invoke("open_external_url", { url: LATEST_RELEASE_URL });
    return;
  }
  if (typeof window !== "undefined") {
    window.open(LATEST_RELEASE_URL, "_blank", "noopener,noreferrer");
  }
}

export async function checkForAppUpdate(options?: {
  respectSkipped?: boolean;
}): Promise<UpdateCheckResult> {
  if (!isTauriRuntime()) {
    return { status: "unavailable" };
  }

  try {
    const update = await check();
    if (!update) {
      return { status: "up-to-date" };
    }

    if (options?.respectSkipped && isVersionSkipped(update.version)) {
      if (typeof update.close === "function") {
        void update.close().catch(() => {});
      }
      return { status: "skipped", version: update.version };
    }

    const isSelfUpdatable = await queryIsSelfUpdatable();

    return {
      status: "available",
      update: {
        version: update.version,
        body: update.body,
        isSelfUpdatable,
        install: async () => {
          await update.downloadAndInstall();
          await relaunch();
        },
        downloadManually: async () => {
          await openLatestReleasePage();
        },
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { status: "error", message };
  }
}
