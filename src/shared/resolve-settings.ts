import {
  DEFAULT_PLAYBACK_RATE,
  DEFAULT_SEQUENCE_CSV,
  DEFAULT_SEQUENCE_KEY,
  DEFAULT_SKIP_KEY,
  DEFAULT_SKIP_TO_SECONDS,
  DEFAULT_SPEED_KEY,
  type TabSettings,
  isValidSkipToSeconds,
  isValidSpeed,
  parseSequenceCsv,
  tabSettingsKey,
} from "./constants";

type LocalSlice = Record<string, unknown>;

function defaultsFromLocal(local: LocalSlice): TabSettings {
  const speed = local[DEFAULT_SPEED_KEY];
  const skipToSeconds = local[DEFAULT_SKIP_KEY];
  const sequenceRaw = local[DEFAULT_SEQUENCE_KEY];

  return {
    speed: isValidSpeed(speed) ? speed : DEFAULT_PLAYBACK_RATE,
    skipToSeconds: isValidSkipToSeconds(skipToSeconds)
      ? skipToSeconds
      : DEFAULT_SKIP_TO_SECONDS,
    sequenceKeys: parseSequenceCsv(
      typeof sequenceRaw === "string" ? sequenceRaw : DEFAULT_SEQUENCE_CSV,
    ),
  };
}

export function parseTabOverride(value: unknown): TabSettings | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const speed = raw.speed;
  const skipToSeconds = raw.skipToSeconds;
  const sequenceKeys = raw.sequenceKeys;

  if (!isValidSpeed(speed) || !isValidSkipToSeconds(skipToSeconds)) {
    return undefined;
  }
  if (!Array.isArray(sequenceKeys) || !sequenceKeys.every((k) => typeof k === "string")) {
    return undefined;
  }

  return {
    speed,
    skipToSeconds,
    sequenceKeys: sequenceKeys.map((k) => k.trim()).filter(Boolean),
  };
}

export async function resolveTabSettings(tabId: number): Promise<{
  tabId: number;
  settings: TabSettings;
  hasTabOverride: boolean;
}> {
  const key = tabSettingsKey(tabId);
  const session = await chrome.storage.session.get(key);
  const local = await chrome.storage.local.get([
    DEFAULT_SPEED_KEY,
    DEFAULT_SKIP_KEY,
    DEFAULT_SEQUENCE_KEY,
  ]);

  const base = defaultsFromLocal(local);
  const override = parseTabOverride(session[key]);

  if (override) {
    return {
      tabId,
      settings: { ...base, ...override },
      hasTabOverride: true,
    };
  }

  return { tabId, settings: base, hasTabOverride: false };
}

export function normalizeTabSettings(input: {
  speed: number;
  skipToSeconds: number;
  sequenceKeys: string[] | string;
}): TabSettings | undefined {
  if (!isValidSpeed(input.speed) || !isValidSkipToSeconds(input.skipToSeconds)) {
    return undefined;
  }

  const sequenceKeys =
    typeof input.sequenceKeys === "string"
      ? parseSequenceCsv(input.sequenceKeys)
      : input.sequenceKeys.map((k) => k.trim()).filter(Boolean);

  return {
    speed: input.speed,
    skipToSeconds: input.skipToSeconds,
    sequenceKeys,
  };
}