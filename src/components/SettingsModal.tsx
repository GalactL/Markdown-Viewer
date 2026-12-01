import { useEffect, useId, type CSSProperties, type MouseEvent } from "react";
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
}

const cardStyle: CSSProperties = {
  width: "100%",
  maxWidth: "560px",
  maxHeight: "85vh",
  display: "flex",
  flexDirection: "column",
  padding: 0,
  overflow: "hidden",
};

const headerStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "1rem 1.25rem",
  borderBottom: "1px solid var(--border-color)",
};

const bodyStyle: CSSProperties = {
  overflowY: "auto",
  padding: "1rem 1.25rem",
  display: "flex",
  flexDirection: "column",
  gap: "1.25rem",
};

const sectionStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "0.75rem",
};

const sectionTitleStyle: CSSProperties = {
  margin: 0,
  fontSize: "0.75rem",
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  color: "var(--text-secondary)",
  paddingBottom: "0.375rem",
  borderBottom: "1px solid var(--border-color)",
};

const rowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "1rem",
};

const labelStyle: CSSProperties = {
  fontSize: "0.875rem",
  color: "var(--text-primary)",
  display: "flex",
  flexDirection: "column",
  gap: "0.125rem",
};

const selectStyle: CSSProperties = {
  minWidth: "150px",
  height: "32px",
  padding: "0 0.5rem",
  borderRadius: "6px",
  border: "1px solid var(--border-color)",
  backgroundColor: "var(--bg-primary)",
  color: "var(--text-primary)",
  fontFamily: "inherit",
  fontSize: "0.85rem",
};

const rangeContainerStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "0.625rem",
  minWidth: "180px",
  justifyContent: "flex-end",
};

const rangeValueStyle: CSSProperties = {
  minWidth: "46px",
  textAlign: "right",
  fontSize: "0.8125rem",
  color: "var(--text-secondary)",
  fontVariantNumeric: "tabular-nums",
};

const checkboxStyle: CSSProperties = {
  width: "16px",
  height: "16px",
  accentColor: "var(--accent)",
  cursor: "pointer",
};

const footerStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.75rem",
  padding: "0.875rem 1.25rem",
  borderTop: "1px solid var(--border-color)",
  backgroundColor: "var(--bg-secondary)",
};

const closeBtnStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "28px",
  height: "28px",
  padding: 0,
  border: "none",
  borderRadius: "6px",
  background: "transparent",
  color: "var(--text-muted)",
  cursor: "pointer",
};

export function SettingsModal({
  isOpen,
  settings,
  onChange,
  onClose,
  onReset,
}: SettingsModalProps) {
  const idPrefix = useId();
  const titleId = `${idPrefix}-settings-title`;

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

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
    >
      <div className="modal-card" style={cardStyle}>
        <div style={headerStyle}>
          <h2 id={titleId} className="modal-title" style={{ margin: 0 }}>
            Settings
          </h2>
          <button
            type="button"
            style={closeBtnStyle}
            onClick={onClose}
            aria-label="Close settings"
            title="Close (Esc)"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div style={bodyStyle}>
          {/* Appearance */}
          <section style={sectionStyle} aria-labelledby={`${idPrefix}-appearance`}>
            <h3 id={`${idPrefix}-appearance`} style={sectionTitleStyle}>
              Appearance
            </h3>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-theme`} style={labelStyle}>
                Theme
              </label>
              <select
                id={`${idPrefix}-theme`}
                style={selectStyle}
                value={settings.theme}
                onChange={(event) =>
                  update({ theme: event.target.value as ThemeSetting })
                }
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-font-family`} style={labelStyle}>
                Font Family
              </label>
              <select
                id={`${idPrefix}-font-family`}
                style={selectStyle}
                value={settings.fontFamily}
                onChange={(event) =>
                  update({
                    fontFamily: event.target.value as FontFamilySetting,
                  })
                }
              >
                <option value="sans">Sans-serif</option>
                <option value="serif">Serif</option>
                <option value="mono">Monospace</option>
              </select>
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-font-size`} style={labelStyle}>
                Font Size
              </label>
              <div style={rangeContainerStyle}>
                <input
                  id={`${idPrefix}-font-size`}
                  type="range"
                  min={12}
                  max={24}
                  step={1}
                  value={settings.fontSize}
                  onChange={(event) =>
                    update({ fontSize: Number(event.target.value) })
                  }
                />
                <span style={rangeValueStyle}>{settings.fontSize}px</span>
              </div>
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-line-height`} style={labelStyle}>
                Line Height
              </label>
              <div style={rangeContainerStyle}>
                <input
                  id={`${idPrefix}-line-height`}
                  type="range"
                  min={1.2}
                  max={2.2}
                  step={0.05}
                  value={settings.lineHeight}
                  onChange={(event) =>
                    update({ lineHeight: Number(event.target.value) })
                  }
                />
                <span style={rangeValueStyle}>
                  {settings.lineHeight.toFixed(2)}
                </span>
              </div>
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-max-width`} style={labelStyle}>
                Content Width
              </label>
              <select
                id={`${idPrefix}-max-width`}
                style={selectStyle}
                value={settings.maxWidth}
                onChange={(event) =>
                  update({ maxWidth: event.target.value as MaxWidthSetting })
                }
              >
                <option value="720px">Narrow (720px)</option>
                <option value="900px">Standard (900px)</option>
                <option value="100%">Full Width (100%)</option>
              </select>
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-zoom`} style={labelStyle}>
                Zoom
              </label>
              <div style={rangeContainerStyle}>
                <input
                  id={`${idPrefix}-zoom`}
                  type="range"
                  min={ZOOM_MIN}
                  max={ZOOM_MAX}
                  step={5}
                  value={settings.zoom}
                  onChange={(event) =>
                    update({ zoom: Number(event.target.value) })
                  }
                />
                <span style={rangeValueStyle}>{settings.zoom}%</span>
              </div>
            </div>
          </section>

          {/* Behavior */}
          <section style={sectionStyle} aria-labelledby={`${idPrefix}-behavior`}>
            <h3 id={`${idPrefix}-behavior`} style={sectionTitleStyle}>
              Behavior
            </h3>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-default-mode`} style={labelStyle}>
                Default View Mode
              </label>
              <select
                id={`${idPrefix}-default-mode`}
                style={selectStyle}
                value={settings.defaultMode}
                onChange={(event) =>
                  update({
                    defaultMode: event.target.value as DefaultModeSetting,
                  })
                }
              >
                <option value="reader">Reader</option>
                <option value="split">Split Edit</option>
              </select>
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-live-reload`} style={labelStyle}>
                Live Reload on File Change
              </label>
              <input
                id={`${idPrefix}-live-reload`}
                type="checkbox"
                style={checkboxStyle}
                checked={settings.liveReload}
                onChange={(event) =>
                  update({ liveReload: event.target.checked })
                }
              />
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-restore-tabs`} style={labelStyle}>
                Restore Tabs on Startup
              </label>
              <input
                id={`${idPrefix}-restore-tabs`}
                type="checkbox"
                style={checkboxStyle}
                checked={settings.restoreTabs}
                onChange={(event) =>
                  update({ restoreTabs: event.target.checked })
                }
              />
            </div>

            <div style={rowStyle}>
              <label
                htmlFor={`${idPrefix}-open-external-links`}
                style={labelStyle}
              >
                Open External Links in Browser
              </label>
              <input
                id={`${idPrefix}-open-external-links`}
                type="checkbox"
                style={checkboxStyle}
                checked={settings.openExternalLinks}
                onChange={(event) =>
                  update({ openExternalLinks: event.target.checked })
                }
              />
            </div>
          </section>

          {/* Editor */}
          <section style={sectionStyle} aria-labelledby={`${idPrefix}-editor`}>
            <h3 id={`${idPrefix}-editor`} style={sectionTitleStyle}>
              Editor
            </h3>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-line-numbers`} style={labelStyle}>
                Show Line Numbers
              </label>
              <input
                id={`${idPrefix}-line-numbers`}
                type="checkbox"
                style={checkboxStyle}
                checked={settings.lineNumbers}
                onChange={(event) =>
                  update({ lineNumbers: event.target.checked })
                }
              />
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-word-wrap`} style={labelStyle}>
                Word Wrap
              </label>
              <input
                id={`${idPrefix}-word-wrap`}
                type="checkbox"
                style={checkboxStyle}
                checked={settings.wordWrap}
                onChange={(event) =>
                  update({ wordWrap: event.target.checked })
                }
              />
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-tab-size`} style={labelStyle}>
                Tab Size
              </label>
              <select
                id={`${idPrefix}-tab-size`}
                style={selectStyle}
                value={settings.tabSize}
                onChange={(event) =>
                  update({
                    tabSize: Number(event.target.value) as TabSizeSetting,
                  })
                }
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
              </select>
            </div>

            <div style={rowStyle}>
              <label htmlFor={`${idPrefix}-auto-save`} style={labelStyle}>
                Auto-Save Changes
              </label>
              <input
                id={`${idPrefix}-auto-save`}
                type="checkbox"
                style={checkboxStyle}
                checked={settings.autoSave}
                onChange={(event) =>
                  update({ autoSave: event.target.checked })
                }
              />
            </div>
          </section>
        </div>

        <div style={footerStyle}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleReset}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Reset to Defaults</span>
          </button>

          <button type="button" className="btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
