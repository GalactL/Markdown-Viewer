import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  FONT_FAMILY_STACKS,
  SETTINGS_STORAGE_KEY,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  applySettingsToDocument,
  clampZoom,
  loadSettings,
  normalizeSettings,
  saveSettings,
  type AppSettings,
} from "../settings.ts";

describe("settings state & persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("style");
  });

  it("returns default settings when normalizing empty input", () => {
    expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("clamps numeric fields and falls back on invalid enum values", () => {
    const normalized = normalizeSettings({
      fontSize: 99,
      lineHeight: 0.5,
      zoom: 250,
      theme: "neon" as AppSettings["theme"],
      language: "ja" as AppSettings["language"],
      fontFamily: "comic-sans" as AppSettings["fontFamily"],
      maxWidth: "500px" as AppSettings["maxWidth"],
      defaultMode: "edit" as AppSettings["defaultMode"],
      tabSize: 8 as AppSettings["tabSize"],
    });

    expect(normalized.fontSize).toBe(24);
    expect(normalized.lineHeight).toBe(1.2);
    expect(normalized.zoom).toBe(200);
    expect(normalized.theme).toBe("system");
    expect(normalized.language).toBe("system");
    expect(normalized.fontFamily).toBe("sans");
    expect(normalized.maxWidth).toBe("900px");
    expect(normalized.defaultMode).toBe("reader");
    expect(normalized.tabSize).toBe(2);
  });

  it("clamps lower/upper numeric bounds and handles non-finite numbers", () => {
    const lower = normalizeSettings({
      fontSize: 4,
      lineHeight: 3.5,
      zoom: 30,
    });
    expect(lower.fontSize).toBe(12);
    expect(lower.lineHeight).toBe(2.2);
    expect(lower.zoom).toBe(50);

    const nonFinite = normalizeSettings({
      fontSize: Number.NaN,
      lineHeight: Number.POSITIVE_INFINITY,
      zoom: Number.NEGATIVE_INFINITY,
    });
    expect(nonFinite.fontSize).toBe(DEFAULT_SETTINGS.fontSize);
    expect(nonFinite.lineHeight).toBe(DEFAULT_SETTINGS.lineHeight);
    expect(nonFinite.zoom).toBe(DEFAULT_SETTINGS.zoom);
  });

  it("clamps zoom values with clampZoom to 50..200", () => {
    expect(ZOOM_MIN).toBe(50);
    expect(ZOOM_MAX).toBe(200);
    expect(ZOOM_STEP).toBe(10);
    expect(clampZoom(30)).toBe(50);
    expect(clampZoom(50)).toBe(50);
    expect(clampZoom(125)).toBe(125);
    expect(clampZoom(200)).toBe(200);
    expect(clampZoom(250)).toBe(200);
    expect(clampZoom(Number.NaN)).toBe(DEFAULT_SETTINGS.zoom);
    expect(clampZoom(Number.POSITIVE_INFINITY)).toBe(DEFAULT_SETTINGS.zoom);
  });

  it("round-trips settings through saveSettings and loadSettings", () => {
    const custom: AppSettings = {
      theme: "dark",
      language: "fr",
      fontFamily: "serif",
      fontSize: 18,
      lineHeight: 1.8,
      maxWidth: "720px",
      zoom: 115,
      liveReload: false,
      defaultMode: "split",
      restoreTabs: false,
      openExternalLinks: false,
      checkUpdatesOnStartup: false,
      lineNumbers: false,
      wordWrap: false,
      tabSize: 4,
      autoSave: true,
    };

    saveSettings(custom);
    expect(loadSettings()).toEqual(custom);
  });

  it("recovers gracefully from corrupt or out-of-range stored settings", () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, "{not valid json");
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);

    window.localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ fontSize: 99, lineHeight: 0.5, theme: "invalid" }),
    );
    const loaded = loadSettings();
    expect(loaded.fontSize).toBe(24);
    expect(loaded.lineHeight).toBe(1.2);
    expect(loaded.theme).toBe("system");
  });

  it("applies CSS custom properties to document.documentElement", () => {
    applySettingsToDocument({
      ...DEFAULT_SETTINGS,
      fontFamily: "mono",
      fontSize: 20,
      lineHeight: 1.85,
      maxWidth: "100%",
    });

    const style = document.documentElement.style;
    expect(style.getPropertyValue("--md-font-family")).toBe(
      FONT_FAMILY_STACKS.mono,
    );
    expect(style.getPropertyValue("--md-font-size")).toBe("20px");
    expect(style.getPropertyValue("--md-line-height")).toBe("1.85");
    expect(style.getPropertyValue("--md-max-width")).toBe("100%");
  });

  it("defaults checkUpdatesOnStartup to true and normalizes invalid values", () => {
    expect(DEFAULT_SETTINGS.checkUpdatesOnStartup).toBe(true);
    expect(normalizeSettings({}).checkUpdatesOnStartup).toBe(true);
    expect(
      normalizeSettings({ checkUpdatesOnStartup: false }).checkUpdatesOnStartup,
    ).toBe(false);
    expect(
      normalizeSettings({
        checkUpdatesOnStartup: "yes" as unknown as boolean,
      }).checkUpdatesOnStartup,
    ).toBe(true);
  });

  it("defaults language to system and normalizes valid and invalid values", () => {
    expect(DEFAULT_SETTINGS.language).toBe("system");
    expect(normalizeSettings({}).language).toBe("system");
    const validLanguages: AppSettings["language"][] = [
      "system",
      "en",
      "fr",
      "de",
      "es",
      "pl",
      "it",
      "pt",
      "nl",
    ];
    for (const lang of validLanguages) {
      expect(normalizeSettings({ language: lang }).language).toBe(lang);
    }
    expect(
      normalizeSettings({ language: "ja" as AppSettings["language"] }).language,
    ).toBe("system");
    expect(
      normalizeSettings({ language: "invalid" as AppSettings["language"] })
        .language,
    ).toBe("system");
  });
});
