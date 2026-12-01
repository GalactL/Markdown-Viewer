// @vitest-environment jsdom
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";

const mockInvoke = vi.fn();
const mockCheck = vi.fn();
const mockRelaunch = vi.fn();

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));

vi.mock("@tauri-apps/plugin-updater", () => ({
  check: (...args: unknown[]) => mockCheck(...args),
}));

vi.mock("@tauri-apps/plugin-process", () => ({
  relaunch: (...args: unknown[]) => mockRelaunch(...args),
}));

import {
  LATEST_RELEASE_URL,
  SKIPPED_UPDATE_VERSION_STORAGE_KEY,
  checkForAppUpdate,
  clearSkippedUpdateVersion,
  getSkippedUpdateVersion,
  isVersionSkipped,
  setSkippedUpdateVersion,
} from "./state/updater.ts";
import { UpdatePrompt } from "./components/UpdatePrompt.tsx";
import { SettingsModal } from "./components/SettingsModal.tsx";
import { Toolbar } from "./components/Toolbar.tsx";
import { DEFAULT_SETTINGS, type AppSettings } from "./state/settings.ts";

let activeRoot: Root | null = null;
let activeContainer: HTMLElement | null = null;

function mount(element: React.ReactElement): HTMLElement {
  activeContainer = document.createElement("div");
  document.body.appendChild(activeContainer);
  activeRoot = createRoot(activeContainer);
  act(() => {
    activeRoot!.render(element);
  });
  return activeContainer;
}

function setTauriRuntime(enabled: boolean): void {
  const win = window as unknown as Record<string, unknown>;
  if (enabled) {
    win.__TAURI_INTERNALS__ = {};
  } else {
    delete win.__TAURI_INTERNALS__;
  }
}

beforeEach(() => {
  mockInvoke.mockReset();
  mockCheck.mockReset();
  mockRelaunch.mockReset();
  window.localStorage.clear();
  setTauriRuntime(false);
});

afterEach(() => {
  if (activeRoot) {
    act(() => {
      activeRoot!.unmount();
    });
    activeRoot = null;
  }
  if (activeContainer) {
    activeContainer.remove();
    activeContainer = null;
  }
  window.localStorage.clear();
  setTauriRuntime(false);
});

describe("updater skipped version storage", () => {
  it("persists, reads, checks, and clears skipped version in localStorage", () => {
    expect(getSkippedUpdateVersion()).toBeNull();
    expect(isVersionSkipped("0.3.0")).toBe(false);

    setSkippedUpdateVersion("0.3.0");
    expect(
      window.localStorage.getItem(SKIPPED_UPDATE_VERSION_STORAGE_KEY),
    ).toBe("0.3.0");
    expect(getSkippedUpdateVersion()).toBe("0.3.0");
    expect(isVersionSkipped("0.3.0")).toBe(true);
    expect(isVersionSkipped("0.4.0")).toBe(false);

    clearSkippedUpdateVersion();
    expect(getSkippedUpdateVersion()).toBeNull();
    expect(isVersionSkipped("0.3.0")).toBe(false);
  });
});

describe("checkForAppUpdate service", () => {
  it("returns unavailable when outside Tauri runtime", async () => {
    const result = await checkForAppUpdate();
    expect(result).toEqual({ status: "unavailable" });
    expect(mockCheck).not.toHaveBeenCalled();
  });

  it("returns up-to-date when updater check returns null", async () => {
    setTauriRuntime(true);
    mockCheck.mockResolvedValueOnce(null);

    const result = await checkForAppUpdate();
    expect(result).toEqual({ status: "up-to-date" });
  });

  it("ignores skipped version when respectSkipped is true", async () => {
    setTauriRuntime(true);
    setSkippedUpdateVersion("0.3.0");
    const mockClose = vi.fn().mockResolvedValue(undefined);
    mockCheck.mockResolvedValueOnce({
      version: "0.3.0",
      body: "Bug fixes",
      downloadAndInstall: vi.fn(),
      close: mockClose,
    });

    const result = await checkForAppUpdate({ respectSkipped: true });
    expect(result).toEqual({ status: "skipped", version: "0.3.0" });
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it("runs downloadAndInstall then relaunch when self-updatable", async () => {
    setTauriRuntime(true);
    const callOrder: string[] = [];
    const mockDownloadAndInstall = vi.fn().mockImplementation(async () => {
      callOrder.push("downloadAndInstall");
    });
    mockRelaunch.mockImplementation(async () => {
      callOrder.push("relaunch");
    });
    mockCheck.mockResolvedValueOnce({
      version: "0.3.0",
      body: "Release notes for 0.3.0",
      downloadAndInstall: mockDownloadAndInstall,
      close: vi.fn(),
    });
    mockInvoke.mockResolvedValueOnce(true); // is_self_updatable

    const result = await checkForAppUpdate({ respectSkipped: true });
    expect(result.status).toBe("available");
    if (result.status !== "available") {
      throw new Error("Expected available update");
    }

    expect(result.update.version).toBe("0.3.0");
    expect(result.update.body).toBe("Release notes for 0.3.0");
    expect(result.update.isSelfUpdatable).toBe(true);

    await result.update.install();
    expect(callOrder).toEqual(["downloadAndInstall", "relaunch"]);
  });

  it("opens latest GitHub release URL via open_external_url on non-self-updatable Linux", async () => {
    setTauriRuntime(true);
    mockCheck.mockResolvedValueOnce({
      version: "0.3.0",
      body: "Linux .deb release",
      downloadAndInstall: vi.fn(),
      close: vi.fn(),
    });
    mockInvoke
      .mockResolvedValueOnce(false) // is_self_updatable -> false (.deb)
      .mockResolvedValueOnce(undefined); // open_external_url

    const result = await checkForAppUpdate();
    expect(result.status).toBe("available");
    if (result.status !== "available") {
      throw new Error("Expected available update");
    }

    expect(result.update.isSelfUpdatable).toBe(false);
    await result.update.downloadManually();

    expect(mockInvoke).toHaveBeenCalledWith("open_external_url", {
      url: LATEST_RELEASE_URL,
    });
  });

  it("returns error result when updater check fails", async () => {
    setTauriRuntime(true);
    mockCheck.mockRejectedValueOnce(new Error("Network offline"));

    const result = await checkForAppUpdate();
    expect(result).toEqual({ status: "error", message: "Network offline" });
  });
});

describe("UpdatePrompt component", () => {
  function findButton(container: HTMLElement, text: string): HTMLButtonElement | undefined {
    return Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(
      (btn) => btn.textContent?.trim() === text,
    );
  }

  it("renders Update & Restart, Later, and Skip this version when self-updatable", () => {
    const onUpdateAndRestart = vi.fn();
    const onDownloadUpdate = vi.fn();
    const onLater = vi.fn();
    const onSkipVersion = vi.fn();

    const container = mount(
      <UpdatePrompt
        version="0.3.0"
        body="Added in-app auto-updater."
        isSelfUpdatable={true}
        onUpdateAndRestart={onUpdateAndRestart}
        onDownloadUpdate={onDownloadUpdate}
        onLater={onLater}
        onSkipVersion={onSkipVersion}
      />,
    );

    expect(container.textContent).toContain("Update available: v0.3.0");
    expect(container.textContent).toContain("Added in-app auto-updater.");

    const mdContainer = mount(
      <UpdatePrompt
        version="0.4.0"
        body={"### Highlights\n- **Bold** fix"}
        isSelfUpdatable={true}
        onUpdateAndRestart={onUpdateAndRestart}
        onDownloadUpdate={onDownloadUpdate}
        onLater={onLater}
        onSkipVersion={onSkipVersion}
      />,
    );
    const notes = mdContainer.querySelector(".update-prompt-notes");
    expect(notes?.querySelector("h3")?.textContent).toBe("Highlights");
    expect(notes?.querySelector("strong")?.textContent).toBe("Bold");
    expect(notes?.textContent).not.toContain("###");
    expect(notes?.textContent).not.toContain("**");

    const updateBtn = findButton(container, "Update & Restart");
    expect(updateBtn).toBeTruthy();
    expect(findButton(container, "Download update")).toBeUndefined();

    act(() => {
      updateBtn!.click();
    });
    expect(onUpdateAndRestart).toHaveBeenCalledTimes(1);

    const laterBtn = findButton(container, "Later");
    expect(laterBtn).toBeTruthy();
    act(() => {
      laterBtn!.click();
    });
    expect(onLater).toHaveBeenCalledTimes(1);

    const skipBtn = findButton(container, "Skip this version");
    expect(skipBtn).toBeTruthy();
    act(() => {
      skipBtn!.click();
    });
    expect(onSkipVersion).toHaveBeenCalledTimes(1);
  });

  it("renders Download update instead of Update & Restart when not self-updatable", () => {
    const onUpdateAndRestart = vi.fn();
    const onDownloadUpdate = vi.fn();

    const container = mount(
      <UpdatePrompt
        version="0.3.0"
        isSelfUpdatable={false}
        onUpdateAndRestart={onUpdateAndRestart}
        onDownloadUpdate={onDownloadUpdate}
        onLater={vi.fn()}
        onSkipVersion={vi.fn()}
      />,
    );

    expect(findButton(container, "Update & Restart")).toBeUndefined();
    const downloadBtn = findButton(container, "Download update");
    expect(downloadBtn).toBeTruthy();

    act(() => {
      downloadBtn!.click();
    });
    expect(onDownloadUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdateAndRestart).not.toHaveBeenCalled();
  });
});

describe("SettingsModal updater controls", () => {
  function ControlledModal({
    onCheckForUpdates = vi.fn(),
    updateCheckStatus = null,
    isCheckingForUpdates = false,
  }: {
    onCheckForUpdates?: () => void;
    updateCheckStatus?: string | null;
    isCheckingForUpdates?: boolean;
  }) {
    const [settings, setSettings] = useState<AppSettings>({ ...DEFAULT_SETTINGS });
    return (
      <SettingsModal
        isOpen={true}
        settings={settings}
        onChange={setSettings}
        onClose={vi.fn()}
        onCheckForUpdates={onCheckForUpdates}
        updateCheckStatus={updateCheckStatus}
        isCheckingForUpdates={isCheckingForUpdates}
      />
    );
  }

  it("toggles Check for updates on startup and triggers Check for updates button with inline status", () => {
    const onCheckForUpdates = vi.fn();
    const container = mount(
      <ControlledModal
        onCheckForUpdates={onCheckForUpdates}
        updateCheckStatus="Up to date"
      />,
    );

    const behaviorTab = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ).find((el) => el.textContent?.trim() === "Behavior");
    expect(behaviorTab).toBeTruthy();

    act(() => {
      behaviorTab!.click();
    });

    const labels = Array.from(container.querySelectorAll("label"));
    const startupLabel = labels.find(
      (el) => el.textContent?.trim() === "Check for updates on startup",
    );
    expect(startupLabel).toBeTruthy();

    const switchId = startupLabel!.getAttribute("for");
    const switchBtn = container.querySelector<HTMLButtonElement>(
      `button[id="${switchId}"][role="switch"]`,
    );
    expect(switchBtn).toBeTruthy();
    expect(switchBtn!.getAttribute("aria-checked")).toBe("true");

    act(() => {
      switchBtn!.click();
    });
    expect(switchBtn!.getAttribute("aria-checked")).toBe("false");

    const checkBtn = Array.from(
      container.querySelectorAll<HTMLButtonElement>("button"),
    ).find((el) => el.textContent?.trim() === "Check for updates");
    expect(checkBtn).toBeTruthy();
    expect(container.textContent).toContain("Up to date");

    act(() => {
      checkBtn!.click();
    });
    expect(onCheckForUpdates).toHaveBeenCalledTimes(1);
  });
});

describe("Toolbar update pill and UpdatePrompt patch notes", () => {
  it("renders .toolbar-update-pill when availableUpdateVersion is set and calls onOpenUpdatePrompt on click", () => {
    const onOpenUpdatePrompt = vi.fn();
    const container = mount(
      <Toolbar
        hasActiveTab={false}
        isDirty={false}
        mode="reader"
        isOutlineOpen={false}
        isSearchOpen={false}
        resolvedTheme="light"
        zoom={100}
        onChangeZoom={vi.fn()}
        onOpenFile={vi.fn()}
        onSaveFile={vi.fn()}
        onToggleMode={vi.fn()}
        onToggleOutline={vi.fn()}
        onToggleSearch={vi.fn()}
        onOpenSettings={vi.fn()}
        availableUpdateVersion="0.3.0"
        onOpenUpdatePrompt={onOpenUpdatePrompt}
      />,
    );

    const pill = container.querySelector<HTMLButtonElement>(".toolbar-update-pill");
    expect(pill).toBeTruthy();
    expect(pill!.textContent).toContain("Update v0.3.0");

    act(() => {
      pill!.click();
    });
    expect(onOpenUpdatePrompt).toHaveBeenCalledTimes(1);
  });

  it("displays patch notes body and fallback text when empty in UpdatePrompt", () => {
    const containerWithNotes = mount(
      <UpdatePrompt
        version="0.3.0"
        body="Added non-intrusive update pill."
        isSelfUpdatable={true}
        onUpdateAndRestart={vi.fn()}
        onDownloadUpdate={vi.fn()}
        onLater={vi.fn()}
        onSkipVersion={vi.fn()}
      />,
    );

    const notesEl = containerWithNotes.querySelector(".update-prompt-notes");
    expect(notesEl).toBeTruthy();
    expect(notesEl!.textContent).toBe("Added non-intrusive update pill.");

    act(() => {
      activeRoot!.unmount();
    });
    activeRoot = null;
    activeContainer?.remove();
    activeContainer = null;

    const containerEmptyNotes = mount(
      <UpdatePrompt
        version="0.3.0"
        body="   "
        isSelfUpdatable={true}
        onUpdateAndRestart={vi.fn()}
        onDownloadUpdate={vi.fn()}
        onLater={vi.fn()}
        onSkipVersion={vi.fn()}
      />,
    );

    const fallbackNotesEl = containerEmptyNotes.querySelector(".update-prompt-notes");
    expect(fallbackNotesEl).toBeTruthy();
    expect(fallbackNotesEl!.textContent).toBe("No release notes provided.");
  });
});
