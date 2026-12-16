import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";

import { createSlugger, extractHeadings, type HeadingItem } from "./headings.ts";
import { sanitizeSchema } from "./sanitize.ts";

export interface RenderOptions {
  baseDir?: string;
  resolveLocalImage?: (src: string, baseDir?: string) => string;
}

export interface RenderResult {
  html: string;
  headings: HeadingItem[];
  hasMermaid: boolean;
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const CALLOUT_LABELS: Record<string, string> = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
};

const CALLOUT_REGEX = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\r?\n|$)/i;
const EXPLICIT_URI_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

function getTextContent(node: HastNode): string {
  if (node.type === "text") {
    return node.value ?? "";
  }
  if (!node.children) {
    return "";
  }
  return node.children.map(getTextContent).join("");
}

function getClassList(node: HastNode): string[] {
  const cls = node.properties?.className;
  if (Array.isArray(cls)) {
    return cls.map(String);
  }
  if (typeof cls === "string") {
    return cls.split(/\s+/).filter(Boolean);
  }
  return [];
}

function isSafePathCandidate(value: string): boolean {
  if (
    !value ||
    value.includes("\0") ||
    value.startsWith("/") ||
    value.startsWith("\\") ||
    /^[a-zA-Z]:/.test(value) ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)
  ) {
    return false;
  }

  let depth = 0;
  for (const segment of value.split(/[\\/]+/)) {
    if (!segment || segment === ".") {
      continue;
    }
    if (segment === "..") {
      depth -= 1;
      if (depth < 0) {
        return false;
      }
    } else {
      depth += 1;
    }
  }
  return true;
}

function isSafeRelativeImagePath(src: string): boolean {
  if (!src || src.includes("\0") || /%00/i.test(src)) {
    return false;
  }

  const cleaned = src.split(/[?#]/)[0];
  if (!isSafePathCandidate(cleaned)) {
    return false;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(cleaned);
  } catch {
    return false;
  }

  return isSafePathCandidate(decoded);
}

function visitElements(
  node: HastNode,
  visitor: (el: HastNode, index: number, parent: HastNode) => void,
): void {
  if (!node.children) {
    return;
  }
  for (let i = 0; i < node.children.length; i += 1) {
    const child = node.children[i];
    if (child.type === "element") {
      visitor(child, i, node);
    }
    if (child.children) {
      visitElements(child, visitor);
    }
  }
}

function createRehypeMermaidPlugin(onMermaidFound: () => void) {
  return () => (tree: HastNode) => {
    visitElements(tree, (el, index, parent) => {
      if (el.tagName !== "pre" || !el.children || !parent.children) {
        return;
      }

      const codeEl = el.children.find(
        (child) => child.type === "element" && child.tagName === "code",
      );
      if (!codeEl) {
        return;
      }

      const classes = getClassList(codeEl);
      if (!classes.includes("language-mermaid")) {
        return;
      }

      const source = getTextContent(codeEl).trim();
      onMermaidFound();
      parent.children[index] = {
        type: "element",
        tagName: "div",
        properties: {
          className: ["mermaid"],
        },
        children: [{ type: "text", value: source }],
      };
    });
  };
}

function rehypeGitHubCallouts() {
  return (tree: HastNode) => {
    visitElements(tree, (el) => {
      if (el.tagName !== "blockquote" || !el.children) {
        return;
      }

      const firstParagraphIndex = el.children.findIndex(
        (child) => child.type === "element" && child.tagName === "p",
      );
      if (firstParagraphIndex === -1) {
        return;
      }

      const firstParagraph = el.children[firstParagraphIndex];
      if (!firstParagraph.children || firstParagraph.children.length === 0) {
        return;
      }

      const firstChild = firstParagraph.children[0];
      if (firstChild.type !== "text" || typeof firstChild.value !== "string") {
        return;
      }

      const match = firstChild.value.match(CALLOUT_REGEX);
      if (!match) {
        return;
      }

      const type = match[1].toLowerCase();
      const label = CALLOUT_LABELS[type] ?? match[1];
      const remaining = firstChild.value.slice(match[0].length);

      if (remaining.length > 0) {
        firstChild.value = remaining;
      } else {
        firstParagraph.children.shift();
        if (
          firstParagraph.children[0]?.type === "element" &&
          firstParagraph.children[0]?.tagName === "br"
        ) {
          firstParagraph.children.shift();
        }
      }

      if (firstParagraph.children.length === 0) {
        el.children.splice(firstParagraphIndex, 1);
      }

      const titleNode: HastNode = {
        type: "element",
        tagName: "p",
        properties: {
          className: ["markdown-alert-title"],
        },
        children: [{ type: "text", value: label }],
      };

      el.tagName = "div";
      el.properties = {
        className: ["markdown-alert", `markdown-alert-${type}`],
        dataCallout: type,
      };
      el.children.unshift(titleNode);
    });
  };
}

function rehypeHeadingIds() {
  return (tree: HastNode) => {
    const nextSlug = createSlugger();
    visitElements(tree, (el) => {
      if (!el.tagName || !/^h[1-6]$/.test(el.tagName)) {
        return;
      }
      const text = getTextContent(el).trim();
      if (!text) {
        return;
      }
      el.properties = {
        ...(el.properties ?? {}),
        id: nextSlug(text),
      };
    });
  };
}

function isAllowedRemoteImageUrl(src: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(src);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (
    host === "asset.localhost" ||
    host === "tauri.localhost" ||
    host.endsWith(".asset.localhost") ||
    host.endsWith(".tauri.localhost")
  ) {
    return false;
  }

  return true;
}

function createRehypeLocalImagesPlugin(options?: RenderOptions) {
  return () => (tree: HastNode) => {
    visitElements(tree, (el) => {
      if (el.tagName !== "img" || !el.properties) {
        return;
      }

      const rawSrc = el.properties.src;
      if (typeof rawSrc !== "string") {
        return;
      }

      const trimmed = rawSrc.trim();
      if (!trimmed) {
        return;
      }

      if (trimmed.startsWith("//")) {
        delete el.properties.src;
        return;
      }

      if (EXPLICIT_URI_SCHEME.test(trimmed)) {
        if (!isAllowedRemoteImageUrl(trimmed)) {
          delete el.properties.src;
        }
        return;
      }

      if (!isSafeRelativeImagePath(trimmed)) {
        delete el.properties.src;
        return;
      }

      if (options?.baseDir && options.resolveLocalImage) {
        el.properties.src = options.resolveLocalImage(trimmed, options.baseDir);
      }
    });
  };
}

export async function renderMarkdown(
  source: string,
  options?: RenderOptions,
): Promise<RenderResult> {
  let hasMermaid = false;
  const headings = extractHeadings(source);

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeGitHubCallouts)
    .use(rehypeHeadingIds)
    .use(
      createRehypeMermaidPlugin(() => {
        hasMermaid = true;
      }),
    )
    .use(rehypeKatex)
    .use(rehypeHighlight, { detect: false })
    .use(rehypeSanitize, sanitizeSchema)
    .use(createRehypeLocalImagesPlugin(options))
    .use(rehypeStringify);

  const file = await processor.process(source);

  return {
    html: String(file),
    headings,
    hasMermaid,
  };
}
