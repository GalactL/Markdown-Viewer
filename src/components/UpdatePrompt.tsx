import { useMemo } from "react";
import { Download, ExternalLink, RefreshCw, X } from "lucide-react";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import { sanitizeSchema } from "../markdown/sanitize.ts";
import { formatUpdateVersion } from "../state/updater.ts";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

const patchNotesProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize, sanitizeSchema)
  .use(rehypeStringify);

export interface UpdatePromptProps {
  version: string;
  body?: string;
  isSelfUpdatable: boolean;
  isInstalling?: boolean;
  errorMessage?: string | null;
  language?: ResolvedLanguage;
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
  language = "en",
  onUpdateAndRestart,
  onDownloadUpdate,
  onLater,
  onSkipVersion,
}: UpdatePromptProps) {
  const t = getTranslations(language).updatePrompt;
  const displayVersion = formatUpdateVersion(version);
  const trimmedBody = body?.trim() ?? "";
  const renderedNotes = useMemo(
    () =>
      trimmedBody.length > 0
        ? String(patchNotesProcessor.processSync(trimmedBody))
        : "",
    [trimmedBody],
  );

  return (
    <aside
      className="update-prompt"
      role="region"
      aria-label={t.regionAria(displayVersion)}
    >
      <div className="update-prompt-header">
        <div className="update-prompt-title-group">
          <Download size={16} className="update-prompt-icon" aria-hidden="true" />
          <h2 className="update-prompt-title">{t.title(displayVersion)}</h2>
        </div>
        <button
          type="button"
          className="update-prompt-close-btn"
          onClick={onLater}
          disabled={isInstalling}
          aria-label={t.dismissAria}
          title={t.later}
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      {trimmedBody.length > 0 ? (
        <div
          className="update-prompt-notes markdown-body"
          dangerouslySetInnerHTML={{ __html: renderedNotes }}
        />
      ) : (
        <div className="update-prompt-notes">{t.noReleaseNotes}</div>
      )}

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
            <span>{isInstalling ? t.installing : t.updateAndRestart}</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary update-prompt-btn"
            disabled={isInstalling}
            onClick={onDownloadUpdate}
          >
            <ExternalLink size={14} aria-hidden="true" />
            <span>{t.downloadUpdate}</span>
          </button>
        )}

        <button
          type="button"
          className="btn-secondary update-prompt-btn"
          disabled={isInstalling}
          onClick={onLater}
        >
          {t.later}
        </button>

        <button
          type="button"
          className="text-action-btn update-prompt-skip-btn"
          disabled={isInstalling}
          onClick={onSkipVersion}
        >
          {t.skipVersion}
        </button>
      </div>
    </aside>
  );
}
