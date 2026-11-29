export type ExternalChangeResolution =
  | "NO_CHANGE"
  | "AUTO_RELOAD"
  | "SHOW_CONFLICT";

export interface ExternalChangeTabSnapshot {
  isDirty: boolean;
  content: string;
  savedContent: string;
}

/**
 * Determines how to handle an external disk change for an open tab.
 *
 * - Returns `'NO_CHANGE'` when disk content matches `tab.savedContent`.
 * - Returns `'AUTO_RELOAD'` when the tab has no unsaved edits (`!tab.isDirty`).
 * - Returns `'SHOW_CONFLICT'` when the tab has unsaved edits (`tab.isDirty`),
 *   preventing silent overwrites of user work.
 */
export function resolveExternalChange(
  tab: ExternalChangeTabSnapshot,
  diskContent: string,
): ExternalChangeResolution {
  if (diskContent === tab.savedContent) {
    return "NO_CHANGE";
  }
  if (!tab.isDirty) {
    return "AUTO_RELOAD";
  }
  return "SHOW_CONFLICT";
}
