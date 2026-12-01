import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleTauriWindowShow } from "./App";

describe("scheduleTauriWindowShow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows the window on the first animation frame and only once", () => {
    let rafCallback: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallback = cb;
      return 42;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const showWindow = vi.fn().mockResolvedValue(undefined);
    const cleanup = scheduleTauriWindowShow(showWindow);

    expect(showWindow).not.toHaveBeenCalled();

    rafCallback?.(16);
    expect(showWindow).toHaveBeenCalledTimes(1);

    // Advancing past the 600ms fallback must not call showWindow a second time
    vi.advanceTimersByTime(600);
    expect(showWindow).toHaveBeenCalledTimes(1);

    cleanup();
  });

  it("falls back to showing the window after 600ms if rAF never fires", () => {
    vi.stubGlobal("requestAnimationFrame", () => 7);
    const cancelRaf = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancelRaf);

    const showWindow = vi.fn().mockResolvedValue(undefined);
    scheduleTauriWindowShow(showWindow);

    vi.advanceTimersByTime(599);
    expect(showWindow).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(showWindow).toHaveBeenCalledTimes(1);
    expect(cancelRaf).toHaveBeenCalledWith(7);
  });

  it("cancels pending rAF and fallback timer on cleanup", () => {
    vi.stubGlobal("requestAnimationFrame", () => 99);
    const cancelRaf = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancelRaf);

    const showWindow = vi.fn().mockResolvedValue(undefined);
    const cleanup = scheduleTauriWindowShow(showWindow);

    cleanup();
    expect(cancelRaf).toHaveBeenCalledWith(99);

    vi.advanceTimersByTime(1000);
    expect(showWindow).not.toHaveBeenCalled();
  });

  it("swallows rejections from showWindow", async () => {
    let rafCallback: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallback = cb;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    const showWindow = vi.fn().mockRejectedValue(new Error("show failed"));
    scheduleTauriWindowShow(showWindow);

    rafCallback?.(16);
    expect(showWindow).toHaveBeenCalledTimes(1);
    await Promise.resolve();
  });
});
