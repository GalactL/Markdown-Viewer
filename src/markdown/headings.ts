export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

/**
 * Strips common inline Markdown formatting from heading text so outline labels
 * and generated slugs match the rendered heading text.
 */
function stripInlineMarkdown(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/<[^>]+>/g, "")
    .trim();
}

/**
 * Generates a GitHub-style heading slug. When a `seen` map is provided,
 * repeated slugs are deduplicated with `-1`, `-2`, etc.
 */
export function slugify(text: string, seen?: Map<string, number>): string {
  const base =
    text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "heading";

  if (!seen) {
    return base;
  }

  if (!seen.has(base)) {
    seen.set(base, 0);
    return base;
  }

  let index = (seen.get(base) ?? 0) + 1;
  let candidate = `${base}-${index}`;
  while (seen.has(candidate)) {
    index += 1;
    candidate = `${base}-${index}`;
  }
  seen.set(base, index);
  seen.set(candidate, 0);
  return candidate;
}

/**
 * Creates a stateful slugger for a single document pass so repeated headings
 * receive deterministic `-1`, `-2`, ... suffixes.
 */
export function createSlugger(): (text: string) => string {
  const seen = new Map<string, number>();
  return (text: string) => slugify(text, seen);
}

/**
 * Extracts ATX headings (`#` through `######`) from Markdown source while
 * ignoring headings inside fenced code blocks (``` or ~~~).
 */
export function extractHeadings(markdown: string): HeadingItem[] {
  const headings: HeadingItem[] = [];
  const nextSlug = createSlugger();
  const lines = markdown.split(/\r?\n/);

  let activeFenceChar: "`" | "~" | null = null;
  let activeFenceLen = 0;

  for (const line of lines) {
    if (activeFenceChar !== null) {
      const closeMatch = line.match(/^\s{0,3}(`{3,}|~{3,})\s*$/);
      if (
        closeMatch &&
        closeMatch[1][0] === activeFenceChar &&
        closeMatch[1].length >= activeFenceLen
      ) {
        activeFenceChar = null;
        activeFenceLen = 0;
      }
      continue;
    }

    const openMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (openMatch) {
      const fence = openMatch[1];
      const fenceChar = fence[0] as "`" | "~";
      // Backtick info strings cannot contain backticks per CommonMark
      const rest = line.slice(openMatch[0].length);
      if (fenceChar === "~" || !rest.includes("`")) {
        activeFenceChar = fenceChar;
        activeFenceLen = fence.length;
        continue;
      }
    }

    const headingMatch = line.match(
      /^\s{0,3}(#{1,6})(?:\s+(.*?))?(?:\s+#+\s*)?$/,
    );
    if (!headingMatch) {
      continue;
    }

    const level = headingMatch[1].length;
    const rawText = (headingMatch[2] ?? "").trim();
    const text = stripInlineMarkdown(rawText);
    if (!text) {
      continue;
    }

    headings.push({
      id: nextSlug(text),
      text,
      level,
    });
  }

  return headings;
}
