import { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export interface SearchBarProps {
  isOpen: boolean;
  query: string;
  matchCount: number;
  activeMatchIndex: number;
  focusTrigger?: number;
  language?: ResolvedLanguage;
  onQueryChange: (query: string) => void;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}

export function SearchBar({
  isOpen,
  query,
  matchCount,
  activeMatchIndex,
  focusTrigger = 0,
  language = "en",
  onQueryChange,
  onNext,
  onPrev,
  onClose,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isOpen, focusTrigger]);

  if (!isOpen) {
    return null;
  }

  const t = getTranslations(language).searchBar;
  const hasQuery = query.trim().length > 0;
  const statusLabel = !hasQuery
    ? ""
    : matchCount === 0
      ? t.zeroResults
      : `${activeMatchIndex + 1} / ${matchCount}`;

  return (
    <div className="search-bar" role="search" aria-label={t.ariaLabel}>
      <Search className="search-bar-icon" size={14} aria-hidden="true" />
      <input
        ref={inputRef}
        type="text"
        className="search-bar-input"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          } else if (event.key === "Enter") {
            event.preventDefault();
            if (event.shiftKey) {
              onPrev();
            } else {
              onNext();
            }
          }
        }}
        placeholder={t.placeholder}
        aria-label={t.ariaLabel}
        spellCheck={false}
      />

      {statusLabel && (
        <span
          className={`search-bar-count${matchCount === 0 ? " is-empty" : ""}`}
          aria-live="polite"
        >
          {statusLabel}
        </span>
      )}

      <div className="search-bar-actions">
        <button
          type="button"
          className="search-bar-btn"
          onClick={onPrev}
          disabled={matchCount === 0}
          aria-label={t.prevMatch}
          title={t.prevMatch}
        >
          <ChevronUp size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="search-bar-btn"
          onClick={onNext}
          disabled={matchCount === 0}
          aria-label={t.nextMatch}
          title={t.nextMatch}
        >
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="search-bar-btn"
          onClick={onClose}
          aria-label={t.closeAria}
          title={t.closeTitle}
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
