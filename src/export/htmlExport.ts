export interface HtmlExportOptions {
  title: string;
  bodyHtml: string;
  theme: "light" | "dark";
  themeCss?: string;
  markdownCss?: string;
}

const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const BASE_DOCUMENT_CSS = `*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background-color: var(--bg-primary, #ffffff);
  color: var(--text-primary, #1f2328);
  font-family: var(--md-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif);
}

body {
  padding: 2rem 1.5rem;
}`;

export function escapeHtmlText(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

function sanitizeEmbeddedCss(css: string): string {
  return css
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?script\b[^>]*>/gi, "")
    .replace(/<\/style/gi, "<\\/style");
}

export function buildStandaloneHtml(options: HtmlExportOptions): string {
  const safeTheme: "light" | "dark" = options.theme === "dark" ? "dark" : "light";
  const safeTitle = escapeHtmlText(options.title);

  const cssBlocks = [
    BASE_DOCUMENT_CSS,
    options.themeCss ? sanitizeEmbeddedCss(options.themeCss.trim()) : "",
    options.markdownCss ? sanitizeEmbeddedCss(options.markdownCss.trim()) : "",
  ].filter(Boolean);

  const combinedCss = cssBlocks.join("\n\n");

  return [
    "<!DOCTYPE html>",
    `<html lang="en" data-theme="${safeTheme}">`,
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${safeTitle}</title>`,
    "  <style>",
    combinedCss,
    "  </style>",
    "</head>",
    "<body>",
    '  <main class="markdown-body">',
    options.bodyHtml,
    "  </main>",
    "</body>",
    "</html>",
  ].join("\n");
}
