import { ZOOM_MAX, ZOOM_MIN, ZOOM_STEP, clampZoom } from "../state/settings.ts";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export interface StatusBarProps {
  hasActiveTab: boolean;
  content: string;
  zoom: number;
  language?: ResolvedLanguage;
  onChangeZoom: (zoom: number) => void;
}

export function computeDocumentStats(content: string): {
  words: number;
  lines: number;
} {
  if (content.length === 0) {
    return { words: 0, lines: 0 };
  }
  const trimmed = content.trim();
  const words = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
  const lines = content.split(/\r\n|\r|\n/).length;
  return { words, lines };
}

export function StatusBar({
  hasActiveTab,
  content,
  zoom,
  language = "en",
  onChangeZoom,
}: StatusBarProps) {
  const t = getTranslations(language).statusBar;
  const { words, lines } = hasActiveTab
    ? computeDocumentStats(content)
    : { words: 0, lines: 0 };

  return (
    <footer className="app-statusbar" aria-label={t.ariaLabel}>
      <div className="statusbar-left">
        {hasActiveTab ? (
          <span className="statusbar-stat">{t.stats(words, lines)}</span>
        ) : (
          <span className="statusbar-stat">{t.zoomHint}</span>
        )}
      </div>

      <div className="statusbar-right">
        <button
          type="button"
          className="statusbar-zoom-btn"
          aria-label={t.zoomOutAria}
          title={t.zoomOutTitle}
          disabled={zoom <= ZOOM_MIN}
          onClick={() => onChangeZoom(clampZoom(zoom - ZOOM_STEP))}
        >
          -
        </button>
        <button
          type="button"
          className="statusbar-zoom-value"
          aria-label={t.zoomResetAria}
          title={t.zoomResetTitle}
          disabled={zoom === 100}
          onClick={() => onChangeZoom(100)}
        >
          {zoom}%
        </button>
        <button
          type="button"
          className="statusbar-zoom-btn"
          aria-label={t.zoomInAria}
          title={t.zoomInTitle}
          disabled={zoom >= ZOOM_MAX}
          onClick={() => onChangeZoom(clampZoom(zoom + ZOOM_STEP))}
        >
          +
        </button>
      </div>
    </footer>
  );
}
