import mermaid from "mermaid";

let mermaidRenderCounter = 0;

/**
 * Renders all `.mermaid` diagram containers within `container` using the
 * requested Light or Dark Mermaid theme. Original diagram source is preserved
 * in `data-mermaid-source` so theme toggles can re-render cleanly.
 */
export async function renderMermaidDiagrams(
  container: HTMLElement,
  theme: "light" | "dark",
): Promise<void> {
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(".mermaid"));
  if (nodes.length === 0) {
    return;
  }

  mermaid.initialize({
    startOnLoad: false,
    theme: theme === "dark" ? "dark" : "default",
    securityLevel: "strict",
  });

  for (const node of nodes) {
    let source = node.getAttribute("data-mermaid-source");
    if (source === null) {
      source = (node.textContent ?? "").trim();
      node.setAttribute("data-mermaid-source", source);
    }

    if (!source) {
      continue;
    }

    const id = `mermaid-diagram-${++mermaidRenderCounter}`;
    try {
      const { svg, bindFunctions } = await mermaid.render(id, source);
      node.innerHTML = svg;
      node.setAttribute("data-mermaid-theme", theme);
      bindFunctions?.(node);
    } catch (error) {
      node.textContent = "";
      const errorBox = document.createElement("div");
      errorBox.className = "mermaid-error";
      const message =
        error instanceof Error ? error.message : "Failed to render Mermaid diagram";
      errorBox.textContent = `Mermaid diagram error: ${message}`;
      node.appendChild(errorBox);
    }
  }
}
