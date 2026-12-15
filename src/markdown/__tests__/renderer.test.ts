import { describe, expect, it, vi } from "vitest";
import { extractHeadings, slugify } from "../headings.ts";
import { renderMarkdown } from "../renderer.ts";

describe("markdown renderer pipeline", () => {
  it("renders GFM tables, task lists, strikethrough, and GitHub callouts", async () => {
    const md = [
      "| Feature | Status |",
      "| --- | --- |",
      "| Tables | Done |",
      "",
      "- [x] Completed task",
      "- [ ] Pending task",
      "",
      "~~deprecated~~",
      "",
      "> [!NOTE]",
      "> Helpful note body.",
      "",
      "> [!WARNING]",
      "> Watch out for dragons.",
    ].join("\n");

    const result = await renderMarkdown(md);

    expect(result.html).toContain("<table>");
    expect(result.html).toContain("<th>Feature</th>");
    expect(result.html).toContain("<td>Done</td>");
    expect(result.html).toContain('type="checkbox"');
    expect(result.html).toContain("checked");
    expect(result.html).toContain("disabled");
    expect(result.html).toContain("<del>deprecated</del>");
    expect(result.html).toContain('class="markdown-alert markdown-alert-note"');
    expect(result.html).toContain('data-callout="note"');
    expect(result.html).toContain("Helpful note body.");
    expect(result.html).toContain(
      'class="markdown-alert markdown-alert-warning"',
    );
    expect(result.html).toContain('data-callout="warning"');
    expect(result.html).toContain("Watch out for dragons.");
  });

  it("strips and neutralizes XSS payloads", async () => {
    const md = [
      "<script>alert(1)</script>",
      '<img src="x" onerror="alert(1)">',
      '<iframe src="https://evil.example"></iframe>',
      "[bad](javascript:alert(1))",
      "[also bad](vbscript:msgbox(1))",
      "[html data](data:text/html,<script>alert(1)</script>)",
      "Safe paragraph.",
    ].join("\n\n");

    const result = await renderMarkdown(md);

    expect(result.html).not.toContain("<script");
    expect(result.html).not.toContain("<iframe");
    expect(result.html).not.toContain("onerror");
    expect(result.html).not.toContain("javascript:");
    expect(result.html).not.toContain("vbscript:");
    expect(result.html).not.toContain("data:text/html");
    expect(result.html).toContain("Safe paragraph.");
  });

  it("extracts headings while ignoring fenced code blocks and deduplicating slugs", async () => {
    const md = [
      "# Intro",
      "",
      "```bash",
      "# comment inside bash block",
      "## another comment",
      "```",
      "",
      "~~~md",
      "# ignored tilde block",
      "~~~",
      "",
      "## Setup",
      "### Intro",
      "## Setup",
    ].join("\n");

    const headings = extractHeadings(md);

    expect(headings).toEqual([
      { id: "intro", text: "Intro", level: 1 },
      { id: "setup", text: "Setup", level: 2 },
      { id: "intro-1", text: "Intro", level: 3 },
      { id: "setup-1", text: "Setup", level: 2 },
    ]);

    const result = await renderMarkdown(md);
    expect(result.headings).toEqual(headings);
    expect(result.html).toContain('<h1 id="intro">Intro</h1>');
    expect(result.html).toContain('<h2 id="setup">Setup</h2>');
    expect(result.html).toContain('<h3 id="intro-1">Intro</h3>');
    expect(result.html).toContain('<h2 id="setup-1">Setup</h2>');
  });

  it("slugifies headings in GitHub style", () => {
    expect(slugify("Hello, World!")).toBe("hello-world");
    expect(slugify("Section 1.2: Overview")).toBe("section-12-overview");
  });

  it("renders inline and block KaTeX math and transforms Mermaid code blocks", async () => {
    const md = [
      "Inline formula: $E=mc^2$",
      "",
      "$$",
      "x^2",
      "$$",
      "",
      "```mermaid",
      "graph TD;",
      "  A-->B;",
      "```",
    ].join("\n");

    const result = await renderMarkdown(md);

    expect(result.hasMermaid).toBe(true);
    expect(result.html).toContain("katex");
    expect(result.html).toContain("<math");
    expect(result.html).toContain('<div class="mermaid">graph TD;\n  A-->B;</div>');
  });

  it("escapes HTML inside Mermaid blocks so script tags cannot execute", async () => {
    const md = [
      "```mermaid",
      "graph TD;",
      "  A[<script>alert(1)</script>]-->B;",
      "```",
    ].join("\n");

    const result = await renderMarkdown(md);

    expect(result.hasMermaid).toBe(true);
    expect(result.html).not.toContain("<script>");
    const container = document.createElement("div");
    container.innerHTML = result.html;
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector(".mermaid")?.textContent).toContain(
      "A[<script>alert(1)</script>]-->B;",
    );
  });

  it("resolves relative local images while leaving remote URLs untouched and blocking traversal", async () => {
    const resolveLocalImage = vi.fn(
      (src: string, baseDir?: string) => `asset://localhost/${baseDir}/${src}`,
    );

    const md = [
      "![Local](./img.png)",
      "![Remote](https://example.com/photo.png)",
      "![Traversal](../../secret.png)",
    ].join("\n\n");

    const result = await renderMarkdown(md, {
      baseDir: "docs",
      resolveLocalImage,
    });

    expect(resolveLocalImage).toHaveBeenCalledTimes(1);
    expect(resolveLocalImage).toHaveBeenCalledWith("./img.png", "docs");
    expect(result.html).toContain('src="asset://localhost/docs/./img.png"');
    expect(result.html).toContain('src="https://example.com/photo.png"');
    expect(result.html).not.toContain("secret.png");
  });

  it("blocks percent-encoded traversal, UNC paths, and protocol-relative URLs from local image resolution", async () => {
    const resolveLocalImage = vi.fn(
      (src: string, baseDir?: string) => `asset://localhost/${baseDir}/${src}`,
    );

    const md = [
      "![](%2e%2e/%2e%2e/etc/passwd)",
      "![](\\\\\\\\server\\\\share\\\\a.png)",
      "![](//evil.com/a.png)",
    ].join("\n\n");

    const result = await renderMarkdown(md, {
      baseDir: "docs",
      resolveLocalImage,
    });

    expect(resolveLocalImage).not.toHaveBeenCalled();
    expect(result.html).not.toContain("asset:");
    expect(result.html).not.toContain("etc/passwd");
    expect(result.html).not.toContain("server");
    expect(result.html).not.toContain("evil.com");
  });

  it("strips author-supplied asset, tauri, and localhost asset/tauri image URIs", async () => {
    const resolveLocalImage = vi.fn(
      (src: string, baseDir?: string) => `asset://localhost/${baseDir}/${src}`,
    );

    const md = [
      "![a](asset://localhost/%2Fetc%2Fpasswd)",
      "![b](tauri://localhost/index.html)",
      "![c](http://asset.localhost/C%3A%2FWindows%2Fwin.ini)",
      "![d](https://asset.localhost/secret.png)",
      "![e](http://tauri.localhost/secret.png)",
    ].join("\n\n");

    const result = await renderMarkdown(md, {
      baseDir: "docs",
      resolveLocalImage,
    });

    expect(resolveLocalImage).not.toHaveBeenCalled();
    expect(result.html).not.toContain("asset:");
    expect(result.html).not.toContain("passwd");
    expect(result.html).not.toContain("tauri:");
    expect(result.html).not.toContain("index.html");
    expect(result.html).not.toContain("asset.localhost");
    expect(result.html).not.toContain("win.ini");
    expect(result.html).not.toContain("tauri.localhost");
    expect(result.html).not.toContain("secret.png");
    expect(result.html).not.toContain('src="');
  });

  it("strips traversal and protocol-relative image sources even without resolveLocalImage", async () => {
    const md = [
      "![](../../secret.png)",
      "![](//evil.com/a.png)",
      "![Remote](https://example.com/photo.png)",
    ].join("\n\n");

    const result = await renderMarkdown(md);

    expect(result.html).not.toContain("secret.png");
    expect(result.html).not.toContain("evil.com");
    expect(result.html).toContain('src="https://example.com/photo.png"');
  });
});
