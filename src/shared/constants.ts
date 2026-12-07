export const DEFAULT_SPEED_KEY = "defaultPlaybackRate";
export const DEFAULT_SKIP_KEY = "defaultSkipToSeconds";
export const DEFAULT_SEQUENCE_KEY = "defaultSequenceKeys";

export const DEFAULT_PLAYBACK_RATE = 2.4;
export const DEFAULT_SKIP_TO_SECONDS = 90;
export const DEFAULT_SEQUENCE_CSV = "s,s,ArrowRight";

export const APPLY_INTERVAL_MS = 500;
export const SEQUENCE_TIMEOUT_MS = 1000;

export type TabSettings = {
  speed: number;
  skipToSeconds: number;
  sequenceKeys: string[];
};

const TAB_SETTINGS_PREFIX = "tabSettings:";

export function tabSettingsKey(tabId: number): string {
  return `${TAB_SETTINGS_PREFIX}${tabId}`;
}

export function tabIdFromSettingsKey(key: string): number | undefined {
  if (!key.startsWith(TAB_SETTINGS_PREFIX)) return undefined;
  const id = Number.parseInt(key.slice(TAB_SETTINGS_PREFIX.length), 10);
  return Number.isFinite(id) ? id : undefined;
}

export const APPLY_TAB_SETTINGS_MESSAGE = "applyTabSettings" as const;

export function isValidSpeed(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function isValidSkipToSeconds(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function parseSequenceCsv(csv: string): string[] {
  return csv
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function isSkipEnabled(settings: TabSettings): boolean {
  return settings.skipToSeconds > 0 && settings.sequenceKeys.length > 0;
}