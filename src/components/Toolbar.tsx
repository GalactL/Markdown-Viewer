import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  Columns2,
  Download,
  FolderOpen,
  ListTree,
  Minus,
  Moon,
  PenLine,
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
import { formatUpdateVersion } from "../state/updater.ts";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ToolbarProps {
  hasActiveTab: boolean;
  isDirty: boolean;
  mode: TabMode;
  isOutlineOpen: boolean;
  isSearchOpen: boolean;
  resolvedTheme: ResolvedTheme;
  themePreference?: ThemePreference;
  zoom: number;
  language?: ResolvedLanguage;
  onChangeZoom: (zoom: number) => void;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onSelectMode?: (mode: TabMode) => void;
  onToggleMode?: () => void;
  onToggleOutline: () => void;
  onToggleSearch: () => void;
  onToggleTheme?: () => void;
  onCycleTheme?: () => void;
  onOpenSettings: () => void;
  onOpenExport?: () => void;
  exportMenuSlot?: ReactNode;
  availableUpdateVersion?: string | null;
  onOpenUpdatePrompt?: () => void;
}

export function Toolbar({
  hasActiveTab,
  isDirty,
  mode,
  isOutlineOpen,
  isSearchOpen,
  resolvedTheme,
  zoom,
  language = "en",
  onChangeZoom,
  onOpenFile,
  onSaveFile,
  onSelectMode,
  onToggleMode,
  onToggleOutline,
  onToggleSearch,
  onToggleTheme,
  onCycleTheme,
  onOpenSettings,
  onOpenExport,
  exportMenuSlot,
  availableUpdateVersion = null,
  onOpenUpdatePrompt,
}: ToolbarProps) {
  const t = getTranslations(language).toolbar;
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

  const handleThemeToggle = onToggleTheme ?? onCycleTheme;
  const themeLabel =
    resolvedTheme === "light" ? t.switchToDark : t.switchToLight;

  const handleModeClick = (nextMode: TabMode) => {
    if (onSelectMode) {
      onSelectMode(nextMode);
    } else if (nextMode !== mode) {
      onToggleMode?.();
    }
  };

  const renderThemeIcon = () => {
    if (resolvedTheme === "dark") {
      return <Sun size={16} aria-hidden="true" />;
    }
    return <Moon size={16} aria-hidden="true" />;
  };

  const formattedUpdateVersion = availableUpdateVersion
    ? formatUpdateVersion(availableUpdateVersion)
    : null;

  return (
    <header className="app-toolbar" role="toolbar" aria-label={t.ariaLabel}>
      <div className="toolbar-group">
        <button
          type="button"
          className="toolbar-btn"
          onClick={onOpenFile}
          aria-label={t.openAria}
          title={t.openTitle}
        >
          <FolderOpen size={16} aria-hidden="true" />
          <span className="toolbar-label">{t.open}</span>
        </button>

        {hasActiveTab && (
          <button
            type="button"
            className={`toolbar-btn${isDirty ? " is-accent" : ""}`}
            onClick={onSaveFile}
            disabled={!isDirty}
            aria-label={t.saveAria}
            title={isDirty ? t.saveDirtyTitle : t.saveCleanTitle}
          >
            <Save size={16} aria-hidden="true" />
            <span className="toolbar-label">{t.save}</span>
          </button>
        )}
      </div>

      <div className="toolbar-divider" aria-hidden="true" />

      <div className="toolbar-group">
        <div
          className="toolbar-mode-group"
          role="group"
          aria-label={t.viewModeGroupAria}
        >
          <button
            type="button"
            className={`toolbar-mode-btn${mode === "reader" ? " is-active" : ""}`}
            onClick={() => handleModeClick("reader")}
            disabled={!hasActiveTab}
            aria-pressed={mode === "reader"}
            aria-label={t.readerAria}
            title={t.readerTitle}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span className="toolbar-label">{t.reader}</span>
          </button>

          <button
            type="button"
            className={`toolbar-mode-btn${mode === "rich" ? " is-active" : ""}`}
            onClick={() => handleModeClick("rich")}
            disabled={!hasActiveTab}
            aria-pressed={mode === "rich"}
            aria-label={t.richAria}
            title={t.richTitle}
          >
            <PenLine size={15} aria-hidden="true" />
            <span className="toolbar-label">{t.rich}</span>
          </button>

          <button
            type="button"
            className={`toolbar-mode-btn${mode === "split" ? " is-active" : ""}`}
            onClick={() => handleModeClick("split")}
            disabled={!hasActiveTab}
            aria-pressed={mode === "split"}
            aria-label={t.splitAria}
            title={t.splitTitle}
          >
            <Columns2 size={15} aria-hidden="true" />
            <span className="toolbar-label">{t.split}</span>
          </button>
        </div>

        <button
          type="button"
          className={`toolbar-btn${isOutlineOpen ? " is-active" : ""}`}
          onClick={onToggleOutline}
          disabled={!hasActiveTab}
          aria-pressed={isOutlineOpen}
          aria-label={t.outlineAria}
          title={t.outlineTitle}
        >
          <ListTree size={16} aria-hidden="true" />
          <span className="toolbar-label">{t.outline}</span>
        </button>

        <button
          type="button"
          className={`toolbar-btn${isSearchOpen ? " is-active" : ""}`}
          onClick={onToggleSearch}
          disabled={!hasActiveTab}
          aria-pressed={isSearchOpen}
          aria-label={t.findAria}
          title={t.findTitle}
        >
          <Search size={16} aria-hidden="true" />
          <span className="toolbar-label">{t.find}</span>
        </button>
      </div>

      <div className="toolbar-spacer" />

      <div className="toolbar-group">
        <div ref={zoomPopoverRef} className="zoom-control">
          <button
            type="button"
            className={`toolbar-btn zoom-trigger-btn${isZoomOpen ? " is-active" : ""}`}
            onClick={() => setIsZoomOpen((prev) => !prev)}
            aria-label={t.zoomAria(zoom)}
            aria-expanded={isZoomOpen}
            aria-haspopup="dialog"
            title={t.zoomTitle(zoom)}
          >
            <ZoomIn size={16} aria-hidden="true" />
            <span className="zoom-trigger-value">{zoom}%</span>
          </button>

          {isZoomOpen && (
            <div
              className="zoom-popover"
              role="dialog"
              aria-label={t.zoomControlsAria}
            >
              <button
                type="button"
                className="zoom-popover-btn"
                onClick={() => onChangeZoom(clampZoom(zoom - ZOOM_STEP))}
                disabled={zoom <= ZOOM_MIN}
                aria-label={t.zoomOutAria}
                title={t.zoomOutTitle}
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
                aria-label={t.zoomLevelAria}
              />

              <button
                type="button"
                className="zoom-popover-btn"
                onClick={() => onChangeZoom(clampZoom(zoom + ZOOM_STEP))}
                disabled={zoom >= ZOOM_MAX}
                aria-label={t.zoomInAria}
                title={t.zoomInTitle}
              >
                <Plus size={14} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="zoom-reset-btn"
                onClick={() => onChangeZoom(100)}
                disabled={zoom === 100}
                aria-label={t.zoomResetAria}
                title={t.zoomResetTitle}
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
            aria-label={t.exportAria}
            title={t.exportTitle}
          >
            <Download size={16} aria-hidden="true" />
            <span className="toolbar-label">{t.export}</span>
          </button>
        )}

        <button
          type="button"
          className="toolbar-btn toolbar-icon-btn"
          onClick={handleThemeToggle}
          aria-label={themeLabel}
          title={themeLabel}
        >
          {renderThemeIcon()}
        </button>

        {formattedUpdateVersion && (
          <button
            type="button"
            className="toolbar-update-pill"
            onClick={onOpenUpdatePrompt}
            aria-label={t.updatePillAria(formattedUpdateVersion)}
            title={t.updatePillTitle(formattedUpdateVersion)}
          >
            <Download size={13} aria-hidden="true" />
            <span>{t.updatePill(formattedUpdateVersion)}</span>
          </button>
        )}

        <button
          type="button"
          className="toolbar-btn toolbar-icon-btn"
          onClick={onOpenSettings}
          aria-label={t.settingsAria}
          title={t.settingsTitle}
        >
          <Settings size={16} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
