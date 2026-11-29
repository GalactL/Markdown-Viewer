import { describe, expect, it } from "vitest";
import { resolveExternalChange } from "../liveReload.ts";

describe("resolveExternalChange", () => {
  it("returns NO_CHANGE when disk content matches savedContent on a clean tab", () => {
    const result = resolveExternalChange(
      {
        isDirty: false,
        content: "# Title\n\nBody",
        savedContent: "# Title\n\nBody",
      },
      "# Title\n\nBody",
    );

    expect(result).toBe("NO_CHANGE");
  });

  it("returns NO_CHANGE when disk content matches savedContent even if the tab is dirty", () => {
    const result = resolveExternalChange(
      {
        isDirty: true,
        content: "# Title\n\nUnsaved edits",
        savedContent: "# Title\n\nOriginal",
      },
      "# Title\n\nOriginal",
    );

    expect(result).toBe("NO_CHANGE");
  });

  it("returns AUTO_RELOAD when the tab is clean and disk content has changed", () => {
    const result = resolveExternalChange(
      {
        isDirty: false,
        content: "# Old content",
        savedContent: "# Old content",
      },
      "# Updated from disk",
    );

    expect(result).toBe("AUTO_RELOAD");
  });

  it("returns SHOW_CONFLICT when the tab is dirty and disk content has changed", () => {
    const result = resolveExternalChange(
      {
        isDirty: true,
        content: "# Local unsaved edits",
        savedContent: "# Original content",
      },
      "# External disk edits",
    );

    expect(result).toBe("SHOW_CONFLICT");
  });

  it("returns SHOW_CONFLICT for a dirty tab even if disk content happens to equal local content", () => {
    const result = resolveExternalChange(
      {
        isDirty: true,
        content: "# Same text",
        savedContent: "# Original content",
      },
      "# Same text",
    );

    expect(result).toBe("SHOW_CONFLICT");
  });
});
