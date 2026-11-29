import { AlertTriangle, RefreshCw, X } from "lucide-react";

export interface ConflictBannerProps {
  /** Optional file name to display in the conflict message. */
  fileName?: string;
  /** Called when the user chooses to discard local edits and reload from disk. */
  onReload: () => void;
  /** Called when the user chooses to keep their unsaved edits and dismiss the banner. */
  onDismiss: () => void;
}

export function ConflictBanner({
  fileName,
  onReload,
  onDismiss,
}: ConflictBannerProps) {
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
              <strong>{fileName}</strong> changed on disk while you have unsaved
              edits.
            </>
          ) : (
            "This file changed on disk while you have unsaved edits."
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
          <span>Reload from disk</span>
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
          <span>Keep my edits</span>
        </button>
      </div>
    </div>
  );
}
