export type ThemeSetting = "light" | "dark" | "system";
export type LanguageSetting =
  | "system"
  | "en"
  | "fr"
  | "de"
  | "es"
  | "pl"
  | "it"
  | "pt"
  | "nl";
export type FontFamilySetting = "sans" | "serif" | "mono";
export type MaxWidthSetting = "720px" | "900px" | "100%";
export type DefaultModeSetting = "reader" | "split";
export type TabSizeSetting = 2 | 4;

export interface AppSettings {
  theme: ThemeSetting;
  language: LanguageSetting;
  fontFamily: FontFamilySetting;
  fontSize: number;
  lineHeight: number;
  maxWidth: MaxWidthSetting;
  zoom: number;
  liveReload: boolean;
  defaultMode: DefaultModeSetting;
  restoreTabs: boolean;
  openExternalLinks: boolean;
  checkUpdatesOnStartup: boolean;
  lineNumbers: boolean;
  wordWrap: boolean;
  tabSize: TabSizeSetting;
  autoSave: boolean;
}

export const SETTINGS_STORAGE_KEY = "md-viewer:settings";

export const ZOOM_MIN = 50;
export const ZOOM_MAX = 200;
export const ZOOM_STEP = 10;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  language: "system",
  fontFamily: "sans",
  fontSize: 16,
  lineHeight: 1.65,
  maxWidth: "900px",
  zoom: 100,
  liveReload: true,
  defaultMode: "reader",
  restoreTabs: true,
  openExternalLinks: true,
  checkUpdatesOnStartup: true,
  lineNumbers: true,
  wordWrap: true,
  tabSize: 2,
  autoSave: false,
};

const VALID_THEMES: ReadonlySet<string> = new Set(["light", "dark", "system"]);
const VALID_LANGUAGES: ReadonlySet<string> = new Set([
  "system",
  "en",
  "fr",
  "de",
  "es",
  "pl",
  "it",
  "pt",
  "nl",
]);
const VALID_FONT_FAMILIES: ReadonlySet<string> = new Set([
  "sans",
  "serif",
  "mono",
]);
const VALID_MAX_WIDTHS: ReadonlySet<string> = new Set([
  "720px",
  "900px",
  "100%",
]);
const VALID_DEFAULT_MODES: ReadonlySet<string> = new Set(["reader", "split"]);

export const FONT_FAMILY_STACKS: Record<FontFamilySetting, string> = {
  sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
};

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

export function clampZoom(value: number): number {
  return clampNumber(value, ZOOM_MIN, ZOOM_MAX, DEFAULT_SETTINGS.zoom);
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * Normalizes a partial or untrusted settings object into a valid AppSettings
 * instance by clamping numeric ranges and validating enum/boolean fields.
 */
export function normalizeSettings(
  raw?: Partial<AppSettings> | null,
): AppSettings {
  const input: Record<string, unknown> =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const theme: ThemeSetting =
    typeof input.theme === "string" && VALID_THEMES.has(input.theme)
      ? (input.theme as ThemeSetting)
      : DEFAULT_SETTINGS.theme;

  const language: LanguageSetting =
    typeof input.language === "string" && VALID_LANGUAGES.has(input.language)
      ? (input.language as LanguageSetting)
      : DEFAULT_SETTINGS.language;

  const fontFamily: FontFamilySetting =
    typeof input.fontFamily === "string" &&
    VALID_FONT_FAMILIES.has(input.fontFamily)
      ? (input.fontFamily as FontFamilySetting)
      : DEFAULT_SETTINGS.fontFamily;

  const maxWidth: MaxWidthSetting =
    typeof input.maxWidth === "string" && VALID_MAX_WIDTHS.has(input.maxWidth)
      ? (input.maxWidth as MaxWidthSetting)
      : DEFAULT_SETTINGS.maxWidth;

  const defaultMode: DefaultModeSetting =
    typeof input.defaultMode === "string" &&
    VALID_DEFAULT_MODES.has(input.defaultMode)
      ? (input.defaultMode as DefaultModeSetting)
      : DEFAULT_SETTINGS.defaultMode;

  const tabSize: TabSizeSetting =
    input.tabSize === 2 || input.tabSize === 4
      ? input.tabSize
      : DEFAULT_SETTINGS.tabSize;

  return {
    theme,
    language,
    fontFamily,
    fontSize: clampNumber(input.fontSize, 12, 24, DEFAULT_SETTINGS.fontSize),
    lineHeight: clampNumber(
      input.lineHeight,
      1.2,
      2.2,
      DEFAULT_SETTINGS.lineHeight,
    ),
    maxWidth,
    zoom: clampNumber(input.zoom, ZOOM_MIN, ZOOM_MAX, DEFAULT_SETTINGS.zoom),
    liveReload: normalizeBoolean(input.liveReload, DEFAULT_SETTINGS.liveReload),
    defaultMode,
    restoreTabs: normalizeBoolean(
      input.restoreTabs,
      DEFAULT_SETTINGS.restoreTabs,
    ),
    openExternalLinks: normalizeBoolean(
      input.openExternalLinks,
      DEFAULT_SETTINGS.openExternalLinks,
    ),
    checkUpdatesOnStartup: normalizeBoolean(
      input.checkUpdatesOnStartup,
      DEFAULT_SETTINGS.checkUpdatesOnStartup,
    ),
    lineNumbers: normalizeBoolean(
      input.lineNumbers,
      DEFAULT_SETTINGS.lineNumbers,
    ),
    wordWrap: normalizeBoolean(input.wordWrap, DEFAULT_SETTINGS.wordWrap),
    tabSize,
    autoSave: normalizeBoolean(input.autoSave, DEFAULT_SETTINGS.autoSave),
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
      return globalThis.localStorage ?? null;
    }
  } catch {
    // Ignore restricted storage access
  }
  return null;
}

/**
 * Loads settings from localStorage, returning normalized defaults if unavailable or corrupt.
 */
export function loadSettings(): AppSettings {
  const storage = getStorage();
  if (!storage) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...DEFAULT_SETTINGS };
    }
    return normalizeSettings(parsed as Partial<AppSettings>);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Persists normalized settings to localStorage safely (no-op in non-browser environments).
 */
export function saveSettings(settings: AppSettings): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  try {
    const normalized = normalizeSettings(settings);
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or restricted environment errors
  }
}

/**
 * Applies typography and layout CSS custom properties to document.documentElement.
 */
export function applySettingsToDocument(settings: AppSettings): void {
  if (typeof document === "undefined" || !document.documentElement) {
    return;
  }

  const normalized = normalizeSettings(settings);
  const rootStyle = document.documentElement.style;

  rootStyle.setProperty(
    "--md-font-family",
    FONT_FAMILY_STACKS[normalized.fontFamily],
  );
  rootStyle.setProperty("--md-font-size", `${normalized.fontSize}px`);
  rootStyle.setProperty("--md-line-height", String(normalized.lineHeight));
  rootStyle.setProperty("--md-max-width", normalized.maxWidth);
}
