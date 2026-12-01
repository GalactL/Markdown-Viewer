import { ZOOM_MAX, ZOOM_MIN, ZOOM_STEP, clampZoom } from "../state/settings.ts";

export interface StatusBarProps {
  hasActiveTab: boolean;
  content: string;
  zoom: number;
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
  onChangeZoom,
}: StatusBarProps) {
  const { words, lines } = hasActiveTab
    ? computeDocumentStats(content)
    : { words: 0, lines: 0 };

  return (
    <footer className="app-statusbar" aria-label="Status bar">
      <div className="statusbar-left">
        {hasActiveTab ? (
          <span className="statusbar-stat">
            {words} {words === 1 ? "word" : "words"} · {lines}{" "}
            {lines === 1 ? "line" : "lines"}
          </span>
        ) : (
          <span className="statusbar-stat">Ctrl+Wheel / Ctrl+± to zoom</span>
        )}
      </div>

      <div className="statusbar-right">
        <button
          type="button"
          className="statusbar-zoom-btn"
          aria-label="Zoom out"
          title="Zoom out (Ctrl+-)"
          disabled={zoom <= ZOOM_MIN}
          onClick={() => onChangeZoom(clampZoom(zoom - ZOOM_STEP))}
        >
          -
        </button>
        <button
          type="button"
          className="statusbar-zoom-value"
          aria-label="Reset zoom to 100%"
          title="Reset zoom (Ctrl+0) · Ctrl+Wheel to zoom"
          disabled={zoom === 100}
          onClick={() => onChangeZoom(100)}
        >
          {zoom}%
        </button>
        <button
          type="button"
          className="statusbar-zoom-btn"
          aria-label="Zoom in"
          title="Zoom in (Ctrl+=)"
          disabled={zoom >= ZOOM_MAX}
          onClick={() => onChangeZoom(clampZoom(zoom + ZOOM_STEP))}
        >
          +
        </button>
      </div>
    </footer>
  );
}
