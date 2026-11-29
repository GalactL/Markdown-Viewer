import { useEffect, useRef, useState } from "react";
import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { HeadingItem } from "../markdown/headings.ts";
import { renderMermaidDiagrams } from "../markdown/mermaid.ts";
import { renderMarkdown } from "../markdown/renderer.ts";
import type { TabItem } from "../state/tabs.ts";

export interface ReaderViewProps {
  tab: TabItem;
  resolvedTheme: "light" | "dark";
  openExternalLinks?: boolean;
  searchQuery?: string;
  activeMatchIndex?: number;
  scrollToHeadingRequest?: { id: string; nonce: number } | null;
  onHeadingsChange?: (headings: HeadingItem[]) => void;
  onSearchMatchesChange?: (count: number) => void;
  onScrollTopChange?: (scrollTop: number) => void;
}

const ALLOWED_EXTERNAL_SCHEMES = new Set(["http:", "https:", "mailto:"]);

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function joinPath(baseDir: string, relativeSrc: string): string {
  const cleanSrc = relativeSrc.replace(/^\.[\\/]/, "");
  const separator = baseDir.includes("\\") ? "\\" : "/";
  const trimmedBase = baseDir.replace(/[\\/]+$/, "");
  const normalizedRel = cleanSrc.replace(/[\\/]+/g, separator);
  return `${trimmedBase}${separator}${normalizedRel}`;
}

function resolveLocalImage(src: string, baseDir?: string): string {
  if (!baseDir) {
    return src;
  }
  const fullPath = joinPath(baseDir, src);
  if (isTauriRuntime()) {
    try {
      return convertFileSrc(fullPath);
    } catch {
      return src;
    }
  }
  return fullPath;
}

function clearSearchHighlights(container: HTMLElement): void {
  const marks = container.querySelectorAll("mark.md-search-match");
  for (const mark of marks) {
    const parent = mark.parentNode;
    if (!parent) {
      continue;
    }
    const textNode = document.createTextNode(mark.textContent ?? "");
    parent.replaceChild(textNode, mark);
    parent.normalize();
  }
}

function applySearchHighlights(
  container: HTMLElement,
  query: string,
): HTMLElement[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [];
  }

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) {
        return NodeFilter.FILTER_REJECT;
      }
      if (
        parent.closest(
          "script, style, .code-copy-btn, .katex, .mermaid, mark.md-search-match",
        )
      ) {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.nodeValue || !node.nodeValue.toLowerCase().includes(needle)) {
        return NodeFilter.FILTER_SKIP;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    textNodes.push(current as Text);
    current = walker.nextNode();
  }

  const marks: HTMLElement[] = [];
  for (const textNode of textNodes) {
    const text = textNode.nodeValue ?? "";
    const lower = text.toLowerCase();
    let offset = 0;
    let matchIndex = lower.indexOf(needle, offset);
    if (matchIndex === -1) {
      continue;
    }

    const fragment = document.createDocumentFragment();
    while (matchIndex !== -1) {
      if (matchIndex > offset) {
        fragment.appendChild(
          document.createTextNode(text.slice(offset, matchIndex)),
        );
      }
      const mark = document.createElement("mark");
      mark.className = "md-search-match";
      mark.textContent = text.slice(matchIndex, matchIndex + needle.length);
      fragment.appendChild(mark);
      marks.push(mark);

      offset = matchIndex + needle.length;
      matchIndex = lower.indexOf(needle, offset);
    }

    if (offset < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(offset)));
    }

    textNode.parentNode?.replaceChild(fragment, textNode);
  }

  return marks;
}

export function ReaderView({
  tab,
  resolvedTheme,
  openExternalLinks = true,
  searchQuery = "",
  activeMatchIndex = 0,
  scrollToHeadingRequest,
  onHeadingsChange,
  onSearchMatchesChange,
  onScrollTopChange,
}: ReaderViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const [renderedHtml, setRenderedHtml] = useState<string>("");
  const [hasMermaid, setHasMermaid] = useState<boolean>(false);

  // Render Markdown -> sanitized HTML + headings
  useEffect(() => {
    let cancelled = false;

    void renderMarkdown(tab.content, {
      baseDir: tab.dir,
      resolveLocalImage,
    }).then((result) => {
      if (cancelled) {
        return;
      }
      setRenderedHtml(result.html);
      setHasMermaid(result.hasMermaid);
      onHeadingsChange?.(result.headings);
    });

    return () => {
      cancelled = true;
    };
  }, [tab.content, tab.dir, onHeadingsChange]);

  // Restore scroll position when switching tabs
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = tab.scrollTop;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab.id]);

  // Inject HTML, copy buttons on <pre><code>, and render Mermaid diagrams
  useEffect(() => {
    const container = articleRef.current;
    if (!container) {
      return;
    }

    container.innerHTML = renderedHtml;

    const timers: number[] = [];
    const preBlocks = Array.from(container.querySelectorAll("pre"));
    for (const pre of preBlocks) {
      const code = pre.querySelector("code");
      if (!code) {
        continue;
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy-btn";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy code block");

      btn.addEventListener("click", () => {
        const text = code.textContent ?? "";
        void navigator.clipboard?.writeText(text).then(() => {
          btn.dataset.copied = "true";
          btn.textContent = "Copied";
          btn.setAttribute("aria-label", "Code copied to clipboard");
          const timer = window.setTimeout(() => {
            delete btn.dataset.copied;
            btn.textContent = "Copy";
            btn.setAttribute("aria-label", "Copy code block");
          }, 1800);
          timers.push(timer);
        });
      });

      pre.appendChild(btn);
    }

    return () => {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    };
  }, [renderedHtml]);

  // Render / re-render Mermaid diagrams after HTML updates or theme changes
  useEffect(() => {
    const container = articleRef.current;
    if (!container || !hasMermaid) {
      return;
    }
    void renderMermaidDiagrams(container, resolvedTheme);
  }, [renderedHtml, hasMermaid, resolvedTheme]);

  // Apply search highlights when query or renderedHtml changes
  useEffect(() => {
    const container = articleRef.current;
    if (!container) {
      return;
    }

    clearSearchHighlights(container);
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      onSearchMatchesChange?.(0);
      return;
    }

    const marks = applySearchHighlights(container, trimmed);
    onSearchMatchesChange?.(marks.length);

    if (marks.length > 0) {
      const clampedIndex =
        ((activeMatchIndex % marks.length) + marks.length) % marks.length;
      const activeMark = marks[clampedIndex];
      activeMark.classList.add("md-search-match-active");
      activeMark.dataset.active = "true";
      activeMark.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [renderedHtml, searchQuery, activeMatchIndex, onSearchMatchesChange]);

  // Smooth scroll to requested outline heading
  useEffect(() => {
    if (!scrollToHeadingRequest || !articleRef.current) {
      return;
    }
    const target =
      articleRef.current.querySelector<HTMLElement>(
        `#${CSS.escape(scrollToHeadingRequest.id)}`,
      ) ?? document.getElementById(scrollToHeadingRequest.id);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [scrollToHeadingRequest]);

  // Intercept anchor and external link clicks
  const handleArticleClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest("a");
    if (!anchor) {
      return;
    }

    const href = anchor.getAttribute("href");
    if (!href) {
      return;
    }

    event.preventDefault();

    if (href.startsWith("#")) {
      const id = decodeURIComponent(href.slice(1));
      if (!id) {
        return;
      }
      const el =
        articleRef.current?.querySelector<HTMLElement>(`#${CSS.escape(id)}`) ??
        document.getElementById(id);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(href);
    } catch {
      return;
    }

    if (!ALLOWED_EXTERNAL_SCHEMES.has(parsed.protocol)) {
      return;
    }

    if (!openExternalLinks) {
      return;
    }

    if (isTauriRuntime()) {
      void invoke("open_external_url", { url: parsed.toString() }).catch(
        () => {},
      );
    } else {
      window.open(parsed.toString(), "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div
      ref={scrollRef}
      className="reader-scroll-container"
      onScroll={(event) => {
        onScrollTopChange?.(event.currentTarget.scrollTop);
      }}
    >
      <article
        ref={articleRef}
        className="markdown-body reader-article"
        onClick={handleArticleClick}
      />
    </div>
  );
}
