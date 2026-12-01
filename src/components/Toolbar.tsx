import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  Columns2,
  Download,
  FolderOpen,
  ListTree,
  Minus,
  Monitor,
  Moon,
  Plus,
  Save,
  Search,
  Settings,
  Sun,
  ZoomIn,
} from "lucide-react";
import {
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  clampZoom,
} from "../state/settings.ts";
import type { TabMode } from "../state/tabs.ts";

export type ThemePreference = "light" | "dark" | "system";

export interface ToolbarProps {
  hasActiveTab: boolean;
  isDirty: boolean;
  mode: TabMode;
  isOutlineOpen: boolean;
  isSearchOpen: boolean;
  themePreference: ThemePreference;
  zoom: number;
  onChangeZoom: (zoom: number) => void;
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
  zoom,
  onChangeZoom,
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
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const zoomPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isZoomOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        zoomPopoverRef.current &&
        !zoomPopoverRef.current.contains(event.target as Node)
      ) {
        setIsZoomOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsZoomOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isZoomOpen]);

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
        <div ref={zoomPopoverRef} className="zoom-control">
          <button
            type="button"
            className={`toolbar-btn zoom-trigger-btn${isZoomOpen ? " is-active" : ""}`}
            onClick={() => setIsZoomOpen((prev) => !prev)}
            aria-label={`Zoom: ${zoom}%`}
            aria-expanded={isZoomOpen}
            aria-haspopup="dialog"
            title={`Zoom: ${zoom}% (Ctrl+/-/0)`}
          >
            <ZoomIn size={16} aria-hidden="true" />
            <span className="zoom-trigger-value">{zoom}%</span>
          </button>

          {isZoomOpen && (
            <div
              className="zoom-popover"
              role="dialog"
              aria-label="Zoom controls"
            >
              <button
                type="button"
                className="zoom-popover-btn"
                onClick={() => onChangeZoom(clampZoom(zoom - ZOOM_STEP))}
                disabled={zoom <= ZOOM_MIN}
                aria-label="Zoom out"
                title="Zoom out (Ctrl+-)"
              >
                <Minus size={14} aria-hidden="true" />
              </button>

              <input
                type="range"
                className="zoom-slider"
                min={ZOOM_MIN}
                max={ZOOM_MAX}
                step={5}
                value={zoom}
                onChange={(event) =>
                  onChangeZoom(clampZoom(Number(event.target.value)))
                }
                aria-label="Zoom level"
              />

              <button
                type="button"
                className="zoom-popover-btn"
                onClick={() => onChangeZoom(clampZoom(zoom + ZOOM_STEP))}
                disabled={zoom >= ZOOM_MAX}
                aria-label="Zoom in"
                title="Zoom in (Ctrl++)"
              >
                <Plus size={14} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="zoom-reset-btn"
                onClick={() => onChangeZoom(100)}
                disabled={zoom === 100}
                aria-label="Reset zoom to 100%"
                title="Reset zoom (Ctrl+0)"
              >
                100%
              </button>
            </div>
          )}
        </div>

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
