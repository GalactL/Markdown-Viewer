import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import {
  bracketMatching,
  defaultHighlightStyle,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers as cmLineNumbers,
} from "@codemirror/view";

export interface SplitEditorProps {
  content: string;
  theme: "light" | "dark";
  lineNumbers?: boolean;
  wordWrap?: boolean;
  tabSize?: number;
  onChange: (val: string) => void;
  onSave?: () => void;
  readerElement: ReactNode;
}

const MIN_SPLIT_PERCENT = 20;
const MAX_SPLIT_PERCENT = 80;
const DEFAULT_SPLIT_PERCENT = 50;

const baseEditorTheme = EditorView.theme({
  "&": {
    height: "100%",
    width: "100%",
    fontSize: "0.9rem",
    fontFamily: "var(--md-mono-font-family)",
  },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "var(--md-mono-font-family)",
    lineHeight: "1.6",
  },
  ".cm-content": {
    padding: "1rem 0.75rem",
  },
  ".cm-gutters": {
    borderRight: "1px solid var(--border-color)",
  },
  "&.cm-focused": {
    outline: "none",
  },
});

const lightEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "var(--bg-secondary)",
      color: "var(--text-primary)",
    },
    ".cm-gutters": {
      backgroundColor: "var(--bg-secondary)",
      color: "var(--text-muted)",
    },
    ".cm-activeLine": {
      backgroundColor: "rgba(9, 105, 218, 0.06)",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(9, 105, 218, 0.1)",
    },
  },
  { dark: false },
);

function buildThemeExtension(theme: "light" | "dark"): Extension {
  return theme === "dark"
    ? oneDark
    : [lightEditorTheme, syntaxHighlighting(defaultHighlightStyle, { fallback: true })];
}

function buildLineNumbersExtension(enabled: boolean): Extension {
  return enabled ? [cmLineNumbers(), highlightActiveLineGutter()] : [];
}

function buildWordWrapExtension(enabled: boolean): Extension {
  return enabled ? EditorView.lineWrapping : [];
}

function buildTabSizeExtension(tabSize: number): Extension {
  const safeSize = Math.max(1, Math.min(8, Math.floor(tabSize)));
  return [
    EditorState.tabSize.of(safeSize),
    indentUnit.of(" ".repeat(safeSize)),
  ];
}

export function SplitEditor({
  content,
  theme,
  lineNumbers = true,
  wordWrap = true,
  tabSize = 2,
  onChange,
  onSave,
  readerElement,
}: SplitEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorHostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const isSyncingExternalRef = useRef(false);

  const themeCompartmentRef = useRef(new Compartment());
  const lineNumbersCompartmentRef = useRef(new Compartment());
  const wordWrapCompartmentRef = useRef(new Compartment());
  const tabSizeCompartmentRef = useRef(new Compartment());

  const [splitPercent, setSplitPercent] = useState<number>(DEFAULT_SPLIT_PERCENT);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Initialize CodeMirror 6 EditorView once on mount
  useEffect(() => {
    const host = editorHostRef.current;
    if (!host) {
      return;
    }

    const saveKeymap = keymap.of([
      {
        key: "Mod-s",
        preventDefault: true,
        run: () => {
          onSaveRef.current?.();
          return true;
        },
      },
    ]);

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged && !isSyncingExternalRef.current) {
        onChangeRef.current(update.state.doc.toString());
      }
    });

    const state = EditorState.create({
      doc: content,
      extensions: [
        baseEditorTheme,
        history(),
        drawSelection(),
        highlightActiveLine(),
        bracketMatching(),
        markdown(),
        saveKeymap,
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        themeCompartmentRef.current.of(buildThemeExtension(theme)),
        lineNumbersCompartmentRef.current.of(
          buildLineNumbersExtension(lineNumbers),
        ),
        wordWrapCompartmentRef.current.of(buildWordWrapExtension(wordWrap)),
        tabSizeCompartmentRef.current.of(buildTabSizeExtension(tabSize)),
        updateListener,
      ],
    });

    const view = new EditorView({
      state,
      parent: host,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Initial configuration is applied here; subsequent prop updates use Compartments.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconfigure theme without losing editor state or cursor position
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: themeCompartmentRef.current.reconfigure(
        buildThemeExtension(theme),
      ),
    });
  }, [theme]);

  // Reconfigure line numbers
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: lineNumbersCompartmentRef.current.reconfigure(
        buildLineNumbersExtension(lineNumbers),
      ),
    });
  }, [lineNumbers]);

  // Reconfigure word wrap
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: wordWrapCompartmentRef.current.reconfigure(
        buildWordWrapExtension(wordWrap),
      ),
    });
  }, [wordWrap]);

  // Reconfigure tab size
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: tabSizeCompartmentRef.current.reconfigure(
        buildTabSizeExtension(tabSize),
      ),
    });
  }, [tabSize]);

  // Sync external content changes (e.g. switching tabs or reloading from disk)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }
    const currentDoc = view.state.doc.toString();
    if (currentDoc === content) {
      return;
    }

    isSyncingExternalRef.current = true;
    try {
      view.dispatch({
        changes: {
          from: 0,
          to: currentDoc.length,
          insert: content,
        },
      });
    } finally {
      isSyncingExternalRef.current = false;
    }
  }, [content]);

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const rawPercent = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(
      MIN_SPLIT_PERCENT,
      Math.min(MAX_SPLIT_PERCENT, rawPercent),
    );
    setSplitPercent(clamped);
  }, []);

  const handleDividerPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    updateSplitFromClientX(event.clientX);
  };

  const handleDividerPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) {
      return;
    }
    updateSplitFromClientX(event.clientX);
  };

  const handleDividerPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  const handleDividerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setSplitPercent((prev) => Math.max(MIN_SPLIT_PERCENT, prev - 5));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setSplitPercent((prev) => Math.min(MAX_SPLIT_PERCENT, prev + 5));
    } else if (event.key === "Home") {
      event.preventDefault();
      setSplitPercent(MIN_SPLIT_PERCENT);
    } else if (event.key === "End") {
      event.preventDefault();
      setSplitPercent(MAX_SPLIT_PERCENT);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSplitPercent(DEFAULT_SPLIT_PERCENT);
    }
  };

  return (
    <div
      ref={containerRef}
      className="split-editor-container"
      style={{
        display: "grid",
        gridTemplateColumns: `minmax(0, ${splitPercent}%) 6px minmax(0, ${100 - splitPercent}%)`,
        flex: 1,
        width: "100%",
        height: "100%",
        minWidth: 0,
        minHeight: 0,
        overflow: "hidden",
        userSelect: isDragging ? "none" : undefined,
      }}
    >
      <div
        ref={editorHostRef}
        className="split-editor-pane"
        aria-label="Markdown source editor"
        style={{
          minWidth: 0,
          minHeight: 0,
          height: "100%",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      />

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize editor and preview panes"
        aria-valuemin={MIN_SPLIT_PERCENT}
        aria-valuemax={MAX_SPLIT_PERCENT}
        aria-valuenow={Math.round(splitPercent)}
        tabIndex={0}
        onPointerDown={handleDividerPointerDown}
        onPointerMove={handleDividerPointerMove}
        onPointerUp={handleDividerPointerUp}
        onPointerCancel={handleDividerPointerUp}
        onDoubleClick={() => setSplitPercent(DEFAULT_SPLIT_PERCENT)}
        onKeyDown={handleDividerKeyDown}
        title="Drag to resize panes (double-click to reset)"
        style={{
          cursor: "col-resize",
          backgroundColor: isDragging ? "var(--accent)" : "var(--border-color)",
          transition: isDragging ? "none" : "background-color 0.14s ease",
          touchAction: "none",
        }}
      />

      <div
        className="split-preview-pane"
        aria-label="Live Markdown preview"
        style={{
          minWidth: 0,
          minHeight: 0,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {readerElement}
      </div>
    </div>
  );
}
