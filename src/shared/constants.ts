export const DEFAULT_SPEED_KEY = "defaultPlaybackRate";
export const DEFAULT_PLAYBACK_RATE = 2.4;
export const APPLY_INTERVAL_MS = 500;
export const PROMPT_LABEL = "Video speed";

export function tabSpeedKey(tabId: number): string {
  return `tabSpeed:${tabId}`;
}

export function isValidSpeed(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}