import type { ReactNode } from "react";
import {
  BookOpen,
  Columns2,
  Download,
  FolderOpen,
  ListTree,
  Monitor,
  Moon,
  Save,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import type { TabMode } from "../state/tabs.ts";

export type ThemePreference = "light" | "dark" | "system";

export interface ToolbarProps {
  hasActiveTab: boolean;
  isDirty: boolean;
  mode: TabMode;
  isOutlineOpen: boolean;
  isSearchOpen: boolean;
  themePreference: ThemePreference;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onToggleMode: () => void;
  onToggleOutline: () => void;
  onToggleSearch: () => void;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
  onOpenExport?: () => void;
  exportMenuSlot?: ReactNode;
}

const THEME_LABELS: Record<ThemePreference, string> = {
  light: "Theme: Light (click to switch to Dark)",
  dark: "Theme: Dark (click to switch to System)",
  system: "Theme: System (click to switch to Light)",
};

export function Toolbar({
  hasActiveTab,
  isDirty,
  mode,
  isOutlineOpen,
  isSearchOpen,
  themePreference,
  onOpenFile,
  onSaveFile,
  onToggleMode,
  onToggleOutline,
  onToggleSearch,
  onCycleTheme,
  onOpenSettings,
  onOpenExport,
  exportMenuSlot,
}: ToolbarProps) {
  const renderThemeIcon = () => {
    if (themePreference === "light") {
      return <Sun size={16} aria-hidden="true" />;
    }
    if (themePreference === "dark") {
      return <Moon size={16} aria-hidden="true" />;
    }
    return <Monitor size={16} aria-hidden="true" />;
  };

  return (
    <header className="app-toolbar" role="toolbar" aria-label="Document actions">
      <div className="toolbar-group">
        <button
          type="button"
          className="toolbar-btn"
          onClick={onOpenFile}
          aria-label="Open Markdown file (Ctrl+O)"
          title="Open file (Ctrl+O)"
        >
          <FolderOpen size={16} aria-hidden="true" />
          <span className="toolbar-label">Open</span>
        </button>

        {hasActiveTab && (
          <button
            type="button"
            className={`toolbar-btn${isDirty ? " is-accent" : ""}`}
            onClick={onSaveFile}
            disabled={!isDirty}
            aria-label="Save file (Ctrl+S)"
            title={isDirty ? "Save changes (Ctrl+S)" : "No unsaved changes"}
          >
            <Save size={16} aria-hidden="true" />
            <span className="toolbar-label">Save</span>
          </button>
        )}
      </div>

      <div className="toolbar-divider" aria-hidden="true" />

      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn${mode === "split" ? " is-active" : ""}`}
          onClick={onToggleMode}
          disabled={!hasActiveTab}
          aria-pressed={mode === "split"}
          aria-label={
            mode === "reader"
              ? "Switch to Split Edit mode (Ctrl+E)"
              : "Switch to Reader mode (Ctrl+E)"
          }
          title={
            mode === "reader"
              ? "Switch to Split mode (Ctrl+E)"
              : "Switch to Reader mode (Ctrl+E)"
          }
        >
          {mode === "reader" ? (
            <Columns2 size={16} aria-hidden="true" />
          ) : (
            <BookOpen size={16} aria-hidden="true" />
          )}
          <span className="toolbar-label">
            {mode === "reader" ? "Split" : "Reader"}
          </span>
        </button>

        <button
          type="button"
          className={`toolbar-btn${isOutlineOpen ? " is-active" : ""}`}
          onClick={onToggleOutline}
          disabled={!hasActiveTab}
          aria-pressed={isOutlineOpen}
          aria-label="Toggle outline sidebar (Ctrl+Shift+O)"
          title="Toggle outline (Ctrl+Shift+O)"
        >
          <ListTree size={16} aria-hidden="true" />
          <span className="toolbar-label">Outline</span>
        </button>

        <button
          type="button"
          className={`toolbar-btn${isSearchOpen ? " is-active" : ""}`}
          onClick={onToggleSearch}
          disabled={!hasActiveTab}
          aria-pressed={isSearchOpen}
          aria-label="Find in document (Ctrl+F)"
          title="Find in document (Ctrl+F)"
        >
          <Search size={16} aria-hidden="true" />
          <span className="toolbar-label">Find</span>
        </button>
      </div>

      <div className="toolbar-spacer" />

      <div className="toolbar-group">
        {exportMenuSlot ?? (
          <button
            type="button"
            className="toolbar-btn"
            onClick={onOpenExport}
            disabled={!hasActiveTab}
            aria-haspopup="menu"
            aria-label="Export document"
            title="Export document"
          >
            <Download size={16} aria-hidden="true" />
            <span className="toolbar-label">Export</span>
          </button>
        )}

        <button
          type="button"
          className="toolbar-btn toolbar-icon-btn"
          onClick={onCycleTheme}
          aria-label={THEME_LABELS[themePreference]}
          title={THEME_LABELS[themePreference]}
        >
          {renderThemeIcon()}
        </button>

        <button
          type="button"
          className="toolbar-btn toolbar-icon-btn"
          onClick={onOpenSettings}
          aria-label="Open settings (Ctrl+,)"
          title="Settings (Ctrl+,)"
        >
          <Settings size={16} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
