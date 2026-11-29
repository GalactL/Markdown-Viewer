import { describe, expect, it } from "vitest";

describe("workspace smoke test", () => {
  it("runs in jsdom environment", () => {
    const el = document.createElement("div");
    el.textContent = "Markdown Viewer";
    expect(el.textContent).toBe("Markdown Viewer");
  });
});
