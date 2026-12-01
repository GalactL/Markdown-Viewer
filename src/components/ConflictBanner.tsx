import { AlertTriangle, RefreshCw, X } from "lucide-react";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export interface ConflictBannerProps {
  /** Optional file name to display in the conflict message. */
  fileName?: string;
  language?: ResolvedLanguage;
  /** Called when the user chooses to discard local edits and reload from disk. */
  onReload: () => void;
  /** Called when the user chooses to keep their unsaved edits and dismiss the banner. */
  onDismiss: () => void;
}

export function ConflictBanner({
  fileName,
  language = "en",
  onReload,
  onDismiss,
}: ConflictBannerProps) {
  const t = getTranslations(language).conflict;
  return (
    <div
      className="conflict-banner"
      role="alert"
      aria-live="assertive"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.75rem",
        flexWrap: "wrap",
        padding: "0.5rem 0.875rem",
        backgroundColor: "var(--bg-elevated)",
        borderBottom: "1px solid var(--alert-warning)",
        borderLeft: "4px solid var(--alert-warning)",
        color: "var(--text-primary)",
        fontSize: "0.8125rem",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          minWidth: 0,
          flex: "1 1 auto",
        }}
      >
        <AlertTriangle
          size={16}
          aria-hidden="true"
          style={{ color: "var(--alert-warning)", flexShrink: 0 }}
        />
        <span>
          {fileName ? (
            <>
              <strong>{fileName}</strong> {t.changedSuffix}
            </>
          ) : (
            t.changedGeneric
          )}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          className="btn-secondary"
          onClick={onReload}
          style={{
            height: "28px",
            padding: "0 0.65rem",
            fontSize: "0.75rem",
            gap: "0.35rem",
          }}
        >
          <RefreshCw size={13} aria-hidden="true" />
          <span>{t.reloadFromDisk}</span>
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={onDismiss}
          style={{
            height: "28px",
            padding: "0 0.65rem",
            fontSize: "0.75rem",
            gap: "0.35rem",
          }}
        >
          <X size={13} aria-hidden="true" />
          <span>{t.keepMyEdits}</span>
        </button>
      </div>
    </div>
  );
}
