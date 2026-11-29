import { describe, expect, it } from "vitest";
import { buildStandaloneHtml, escapeHtmlText } from "../htmlExport.ts";

describe("htmlExport", () => {
  it("escapes HTML special characters in text", () => {
    expect(escapeHtmlText(`a & b <c> "d" 'e'`)).toBe(
      "a &amp; b &lt;c&gt; &quot;d&quot; &#39;e&#39;",
    );
  });

  it("builds valid HTML5 with light and dark data-theme attributes", () => {
    const darkHtml = buildStandaloneHtml({
      title: "Architecture Notes",
      bodyHtml: "<h1>Architecture</h1><p>Hello world</p>",
      theme: "dark",
      themeCss: ':root[data-theme="dark"] { --bg-primary: #0d1117; }',
      markdownCss: ".markdown-body { max-width: 820px; }",
    });

    expect(darkHtml.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(darkHtml).toContain('<html lang="en" data-theme="dark">');
    expect(darkHtml).toContain('<meta charset="utf-8">');
    expect(darkHtml).toContain("<title>Architecture Notes</title>");
    expect(darkHtml).toContain(
      ':root[data-theme="dark"] { --bg-primary: #0d1117; }',
    );
    expect(darkHtml).toContain(".markdown-body { max-width: 820px; }");
    expect(darkHtml).toContain(
      '<main class="markdown-body">\n<h1>Architecture</h1><p>Hello world</p>\n  </main>',
    );

    const lightHtml = buildStandaloneHtml({
      title: "Light Doc",
      bodyHtml: "<p>Bright</p>",
      theme: "light",
    });

    expect(lightHtml).toContain('<html lang="en" data-theme="light">');
    expect(lightHtml).toContain("<title>Light Doc</title>");
    expect(lightHtml).toContain("<p>Bright</p>");
  });

  it("escapes <script> tags in title so no script element is emitted", () => {
    const maliciousTitle = '<script>alert("xss")</script>Report & Notes';
    const html = buildStandaloneHtml({
      title: maliciousTitle,
      bodyHtml: "<p>Safe body</p>",
      theme: "light",
    });

    expect(html).not.toContain("<script");
    expect(html).toContain(
      "<title>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;Report &amp; Notes</title>",
    );

    const parsed = new DOMParser().parseFromString(html, "text/html");
    expect(parsed.querySelector("script")).toBeNull();
    expect(parsed.title).toBe(maliciousTitle);
  });

  it("neutralizes style breakout and script tags inside embedded CSS", () => {
    const html = buildStandaloneHtml({
      title: "Styled Doc",
      bodyHtml: "<p>Content</p>",
      theme: "dark",
      themeCss: "body { color: red; }</style><script>alert(1)</script>",
    });

    expect(html).not.toContain("<script");
    const parsed = new DOMParser().parseFromString(html, "text/html");
    expect(parsed.querySelector("script")).toBeNull();
  });
});
