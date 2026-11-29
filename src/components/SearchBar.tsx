import { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";

export interface SearchBarProps {
  isOpen: boolean;
  query: string;
  matchCount: number;
  activeMatchIndex: number;
  focusTrigger?: number;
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

  const hasQuery = query.trim().length > 0;
  const statusLabel = !hasQuery
    ? ""
    : matchCount === 0
      ? "0 results"
      : `${activeMatchIndex + 1} / ${matchCount}`;

  return (
    <div className="search-bar" role="search" aria-label="Find in document">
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
        placeholder="Find in document…"
        aria-label="Find in document"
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
          aria-label="Previous match (Shift+Enter)"
          title="Previous match (Shift+Enter)"
        >
          <ChevronUp size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="search-bar-btn"
          onClick={onNext}
          disabled={matchCount === 0}
          aria-label="Next match (Enter)"
          title="Next match (Enter)"
        >
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="search-bar-btn"
          onClick={onClose}
          aria-label="Close search (Escape)"
          title="Close (Escape)"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
