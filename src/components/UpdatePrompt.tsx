import { Download, ExternalLink, RefreshCw, X } from "lucide-react";
import { formatUpdateVersion } from "../state/updater.ts";

export interface UpdatePromptProps {
  version: string;
  body?: string;
  isSelfUpdatable: boolean;
  isInstalling?: boolean;
  errorMessage?: string | null;
  onUpdateAndRestart: () => void;
  onDownloadUpdate: () => void;
  onLater: () => void;
  onSkipVersion: () => void;
}

export function UpdatePrompt({
  version,
  body,
  isSelfUpdatable,
  isInstalling = false,
  errorMessage = null,
  onUpdateAndRestart,
  onDownloadUpdate,
  onLater,
  onSkipVersion,
}: UpdatePromptProps) {
  const displayVersion = formatUpdateVersion(version);
  const trimmedBody = body?.trim() ?? "";

  return (
    <aside
      className="update-prompt"
      role="region"
      aria-label={`Update available ${displayVersion}`}
    >
      <div className="update-prompt-header">
        <div className="update-prompt-title-group">
          <Download size={16} className="update-prompt-icon" aria-hidden="true" />
          <h2 className="update-prompt-title">
            Update available: {displayVersion}
          </h2>
        </div>
        <button
          type="button"
          className="update-prompt-close-btn"
          onClick={onLater}
          disabled={isInstalling}
          aria-label="Dismiss update notification"
          title="Later"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="update-prompt-notes">
        {trimmedBody.length > 0 ? trimmedBody : "No release notes provided."}
      </div>

      {errorMessage && (
        <p className="update-prompt-error" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="update-prompt-actions">
        {isSelfUpdatable ? (
          <button
            type="button"
            className="btn-primary update-prompt-btn"
            disabled={isInstalling}
            onClick={onUpdateAndRestart}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{isInstalling ? "Installing…" : "Update & Restart"}</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary update-prompt-btn"
            disabled={isInstalling}
            onClick={onDownloadUpdate}
          >
            <ExternalLink size={14} aria-hidden="true" />
            <span>Download update</span>
          </button>
        )}

        <button
          type="button"
          className="btn-secondary update-prompt-btn"
          disabled={isInstalling}
          onClick={onLater}
        >
          Later
        </button>

        <button
          type="button"
          className="text-action-btn update-prompt-skip-btn"
          disabled={isInstalling}
          onClick={onSkipVersion}
        >
          Skip this version
        </button>
      </div>
    </aside>
  );
}
