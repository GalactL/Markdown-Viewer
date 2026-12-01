import {
  useEffect,
  useId,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from "react";
import { RotateCcw, X } from "lucide-react";
import {
  DEFAULT_SETTINGS,
  ZOOM_MAX,
  ZOOM_MIN,
  normalizeSettings,
  type AppSettings,
  type DefaultModeSetting,
  type FontFamilySetting,
  type MaxWidthSetting,
  type TabSizeSetting,
  type ThemeSetting,
} from "../state/settings.ts";

export interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onChange: (nextSettings: AppSettings) => void;
  onClose: () => void;
  onReset?: () => void;
  onCheckForUpdates?: () => void;
  updateCheckStatus?: string | null;
  isCheckingForUpdates?: boolean;
  hasAvailableUpdate?: boolean;
  onOpenUpdatePrompt?: () => void;
}

type SettingsTabId = "appearance" | "behavior" | "editor";

interface SettingsTabDef {
  id: SettingsTabId;
  label: string;
}

const SETTINGS_TABS: readonly SettingsTabDef[] = [
  { id: "appearance", label: "Appearance" },
  { id: "behavior", label: "Behavior" },
  { id: "editor", label: "Editor" },
];

interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string | number> {
  labelledBy: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (nextValue: T) => void;
}

function SegmentedControl<T extends string | number>({
  labelledBy,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div
      className="segmented-control"
      role="group"
      aria-labelledby={labelledBy}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            className={`segmented-btn${isActive ? " is-active" : ""}`}
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

interface ToggleSwitchProps {
  id: string;
  labelledBy: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleSwitch({
  id,
  labelledBy,
  checked,
  onChange,
}: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      className={`toggle-switch${checked ? " is-checked" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-switch-thumb" aria-hidden="true" />
    </button>
  );
}

const THEME_OPTIONS: readonly SegmentedOption<ThemeSetting>[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const FONT_FAMILY_OPTIONS: readonly SegmentedOption<FontFamilySetting>[] = [
  { value: "sans", label: "Sans" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Mono" },
];

const MAX_WIDTH_OPTIONS: readonly SegmentedOption<MaxWidthSetting>[] = [
  { value: "720px", label: "720px" },
  { value: "900px", label: "900px" },
  { value: "100%", label: "100%" },
];

const DEFAULT_MODE_OPTIONS: readonly SegmentedOption<DefaultModeSetting>[] = [
  { value: "reader", label: "Reader" },
  { value: "split", label: "Split" },
];

const TAB_SIZE_OPTIONS: readonly SegmentedOption<TabSizeSetting>[] = [
  { value: 2, label: "2" },
  { value: 4, label: "4" },
];

export function SettingsModal({
  isOpen,
  settings,
  onChange,
  onClose,
  onReset,
  onCheckForUpdates,
  updateCheckStatus = null,
  isCheckingForUpdates = false,
  hasAvailableUpdate = false,
  onOpenUpdatePrompt,
}: SettingsModalProps) {
  const idPrefix = useId();
  const titleId = `${idPrefix}-settings-title`;
  const [activeTab, setActiveTab] = useState<SettingsTabId>("appearance");

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const update = (patch: Partial<AppSettings>) => {
    onChange(normalizeSettings({ ...settings, ...patch }));
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      onChange({ ...DEFAULT_SETTINGS });
    }
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const handleTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % SETTINGS_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = SETTINGS_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = SETTINGS_TABS[nextIndex];
      setActiveTab(nextTab.id);
      const nextEl = document.getElementById(`${idPrefix}-tab-${nextTab.id}`);
      nextEl?.focus();
    }
  };

  const activeTabId = `${idPrefix}-tab-${activeTab}`;
  const activePanelId = `${idPrefix}-panel-${activeTab}`;

  return (
    <div
      className="modal-backdrop settings-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
    >
      <div className="settings-modal">
        <div className="settings-header">
          <h2 id={titleId} className="settings-title">
            Settings
          </h2>
          <button
            type="button"
            className="settings-close-btn"
            onClick={onClose}
            aria-label="Close settings"
            title="Close (Esc)"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div
          className="settings-tabs"
          role="tablist"
          aria-label="Settings categories"
        >
          {SETTINGS_TABS.map((tab, index) => {
            const isSelected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                id={`${idPrefix}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`${idPrefix}-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                className={`settings-tab${isSelected ? " is-active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          id={activePanelId}
          className="settings-body"
          role="tabpanel"
          aria-labelledby={activeTabId}
        >
          {activeTab === "appearance" && (
            <>
              <div className="settings-row">
                <div className="settings-row-info">
                  <span
                    id={`${idPrefix}-theme-label`}
                    className="settings-row-label"
                  >
                    Theme
                  </span>
                  <span className="settings-row-hint">
                    Choose a color theme or follow your OS preference.
                  </span>
                </div>
                <SegmentedControl
                  labelledBy={`${idPrefix}-theme-label`}
                  value={settings.theme}
                  options={THEME_OPTIONS}
                  onChange={(theme) => update({ theme })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span
                    id={`${idPrefix}-font-family-label`}
                    className="settings-row-label"
                  >
                    Font Family
                  </span>
                  <span className="settings-row-hint">
                    Typeface used for reading Markdown documents.
                  </span>
                </div>
                <SegmentedControl
                  labelledBy={`${idPrefix}-font-family-label`}
                  value={settings.fontFamily}
                  options={FONT_FAMILY_OPTIONS}
                  onChange={(fontFamily) => update({ fontFamily })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    htmlFor={`${idPrefix}-font-size`}
                    className="settings-row-label"
                  >
                    Font Size
                  </label>
                  <span className="settings-row-hint">
                    Base text size for rendered Markdown.
                  </span>
                </div>
                <div className="settings-range">
                  <input
                    id={`${idPrefix}-font-size`}
                    type="range"
                    className="settings-range-input"
                    min={12}
                    max={24}
                    step={1}
                    value={settings.fontSize}
                    onChange={(event) =>
                      update({ fontSize: Number(event.target.value) })
                    }
                  />
                  <span className="settings-range-value">
                    {settings.fontSize}px
                  </span>
                </div>
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    htmlFor={`${idPrefix}-line-height`}
                    className="settings-row-label"
                  >
                    Line Height
                  </label>
                  <span className="settings-row-hint">
                    Vertical spacing between lines of prose.
                  </span>
                </div>
                <div className="settings-range">
                  <input
                    id={`${idPrefix}-line-height`}
                    type="range"
                    className="settings-range-input"
                    min={1.2}
                    max={2.2}
                    step={0.05}
                    value={settings.lineHeight}
                    onChange={(event) =>
                      update({ lineHeight: Number(event.target.value) })
                    }
                  />
                  <span className="settings-range-value">
                    {settings.lineHeight.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span
                    id={`${idPrefix}-max-width-label`}
                    className="settings-row-label"
                  >
                    Max Width
                  </span>
                  <span className="settings-row-hint">
                    Maximum horizontal measure of the document column.
                  </span>
                </div>
                <SegmentedControl
                  labelledBy={`${idPrefix}-max-width-label`}
                  value={settings.maxWidth}
                  options={MAX_WIDTH_OPTIONS}
                  onChange={(maxWidth) => update({ maxWidth })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    htmlFor={`${idPrefix}-zoom`}
                    className="settings-row-label"
                  >
                    Zoom
                  </label>
                  <span className="settings-row-hint">
                    Scale document view ({ZOOM_MIN}% to {ZOOM_MAX}%).
                  </span>
                </div>
                <div className="settings-range">
                  <input
                    id={`${idPrefix}-zoom`}
                    type="range"
                    className="settings-range-input"
                    min={ZOOM_MIN}
                    max={ZOOM_MAX}
                    step={5}
                    value={settings.zoom}
                    onChange={(event) =>
                      update({ zoom: Number(event.target.value) })
                    }
                  />
                  <span className="settings-range-value">{settings.zoom}%</span>
                </div>
              </div>
            </>
          )}

          {activeTab === "behavior" && (
            <>
              <div className="settings-row">
                <div className="settings-row-info">
                  <span
                    id={`${idPrefix}-default-mode-label`}
                    className="settings-row-label"
                  >
                    Default Mode
                  </span>
                  <span className="settings-row-hint">
                    Initial view mode when opening a file.
                  </span>
                </div>
                <SegmentedControl
                  labelledBy={`${idPrefix}-default-mode-label`}
                  value={settings.defaultMode}
                  options={DEFAULT_MODE_OPTIONS}
                  onChange={(defaultMode) => update({ defaultMode })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    id={`${idPrefix}-live-reload-label`}
                    htmlFor={`${idPrefix}-live-reload`}
                    className="settings-row-label"
                  >
                    Live Reload
                  </label>
                  <span className="settings-row-hint">
                    Automatically refresh when the file changes on disk.
                  </span>
                </div>
                <ToggleSwitch
                  id={`${idPrefix}-live-reload`}
                  labelledBy={`${idPrefix}-live-reload-label`}
                  checked={settings.liveReload}
                  onChange={(liveReload) => update({ liveReload })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    id={`${idPrefix}-restore-tabs-label`}
                    htmlFor={`${idPrefix}-restore-tabs`}
                    className="settings-row-label"
                  >
                    Restore Tabs
                  </label>
                  <span className="settings-row-hint">
                    Reopen previously open files on startup.
                  </span>
                </div>
                <ToggleSwitch
                  id={`${idPrefix}-restore-tabs`}
                  labelledBy={`${idPrefix}-restore-tabs-label`}
                  checked={settings.restoreTabs}
                  onChange={(restoreTabs) => update({ restoreTabs })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    id={`${idPrefix}-open-external-links-label`}
                    htmlFor={`${idPrefix}-open-external-links`}
                    className="settings-row-label"
                  >
                    Open External Links
                  </label>
                  <span className="settings-row-hint">
                    Open http/https links in your default browser.
                  </span>
                </div>
                <ToggleSwitch
                  id={`${idPrefix}-open-external-links`}
                  labelledBy={`${idPrefix}-open-external-links-label`}
                  checked={settings.openExternalLinks}
                  onChange={(openExternalLinks) =>
                    update({ openExternalLinks })
                  }
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    id={`${idPrefix}-check-updates-label`}
                    htmlFor={`${idPrefix}-check-updates`}
                    className="settings-row-label"
                  >
                    Check for updates on startup
                  </label>
                  <span className="settings-row-hint">
                    Automatically check for new versions when launching the app.
                  </span>
                </div>
                <ToggleSwitch
                  id={`${idPrefix}-check-updates`}
                  labelledBy={`${idPrefix}-check-updates-label`}
                  checked={settings.checkUpdatesOnStartup}
                  onChange={(checkUpdatesOnStartup) =>
                    update({ checkUpdatesOnStartup })
                  }
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">Updates</span>
                  <span className="settings-row-hint">
                    Check GitHub Releases for a newer version.
                  </span>
                  {updateCheckStatus && (
                    <span
                      className="settings-update-status"
                      role="status"
                      aria-live="polite"
                    >
                      {updateCheckStatus}
                    </span>
                  )}
                </div>
                <div className="settings-update-actions">
                  {hasAvailableUpdate && onOpenUpdatePrompt && (
                    <button
                      type="button"
                      className="btn-secondary settings-update-btn"
                      onClick={onOpenUpdatePrompt}
                    >
                      View patch notes
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary settings-update-btn"
                    disabled={isCheckingForUpdates}
                    onClick={() => onCheckForUpdates?.()}
                  >
                    Check for updates
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === "editor" && (
            <>
              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    id={`${idPrefix}-line-numbers-label`}
                    htmlFor={`${idPrefix}-line-numbers`}
                    className="settings-row-label"
                  >
                    Line Numbers
                  </label>
                  <span className="settings-row-hint">
                    Show line numbers in the split editor gutter.
                  </span>
                </div>
                <ToggleSwitch
                  id={`${idPrefix}-line-numbers`}
                  labelledBy={`${idPrefix}-line-numbers-label`}
                  checked={settings.lineNumbers}
                  onChange={(lineNumbers) => update({ lineNumbers })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    id={`${idPrefix}-word-wrap-label`}
                    htmlFor={`${idPrefix}-word-wrap`}
                    className="settings-row-label"
                  >
                    Word Wrap
                  </label>
                  <span className="settings-row-hint">
                    Wrap long lines inside the Markdown editor.
                  </span>
                </div>
                <ToggleSwitch
                  id={`${idPrefix}-word-wrap`}
                  labelledBy={`${idPrefix}-word-wrap-label`}
                  checked={settings.wordWrap}
                  onChange={(wordWrap) => update({ wordWrap })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span
                    id={`${idPrefix}-tab-size-label`}
                    className="settings-row-label"
                  >
                    Tab Size
                  </span>
                  <span className="settings-row-hint">
                    Number of spaces inserted per indentation level.
                  </span>
                </div>
                <SegmentedControl
                  labelledBy={`${idPrefix}-tab-size-label`}
                  value={settings.tabSize}
                  options={TAB_SIZE_OPTIONS}
                  onChange={(tabSize) => update({ tabSize })}
                />
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <label
                    id={`${idPrefix}-auto-save-label`}
                    htmlFor={`${idPrefix}-auto-save`}
                    className="settings-row-label"
                  >
                    Auto-save
                  </label>
                  <span className="settings-row-hint">
                    Automatically save edits after a brief pause.
                  </span>
                </div>
                <ToggleSwitch
                  id={`${idPrefix}-auto-save`}
                  labelledBy={`${idPrefix}-auto-save-label`}
                  checked={settings.autoSave}
                  onChange={(autoSave) => update({ autoSave })}
                />
              </div>
            </>
          )}
        </div>

        <div className="settings-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleReset}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset to defaults</span>
          </button>

          <button type="button" className="btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
