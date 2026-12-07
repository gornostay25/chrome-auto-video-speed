import {
  DEFAULT_PLAYBACK_RATE,
  DEFAULT_SEQUENCE_CSV,
  DEFAULT_SEQUENCE_KEY,
  DEFAULT_SKIP_KEY,
  DEFAULT_SKIP_TO_SECONDS,
  DEFAULT_SPEED_KEY,
  isValidSkipToSeconds,
  isValidSpeed,
} from "../shared/constants";

function requireElement<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

const speedInput = requireElement<HTMLInputElement>("#speed");
const skipToInput = requireElement<HTMLInputElement>("#skipTo");
const sequenceInput = requireElement<HTMLInputElement>("#sequence");

let persistTimer: ReturnType<typeof setTimeout> | undefined;

async function load(): Promise<void> {
  const stored = await chrome.storage.local.get([
    DEFAULT_SPEED_KEY,
    DEFAULT_SKIP_KEY,
    DEFAULT_SEQUENCE_KEY,
  ]);

  const speed = stored[DEFAULT_SPEED_KEY];
  const skipTo = stored[DEFAULT_SKIP_KEY];
  const sequence = stored[DEFAULT_SEQUENCE_KEY];

  speedInput.value = String(isValidSpeed(speed) ? speed : DEFAULT_PLAYBACK_RATE);
  skipToInput.value = String(
    isValidSkipToSeconds(skipTo) ? skipTo : DEFAULT_SKIP_TO_SECONDS,
  );
  sequenceInput.value =
    typeof sequence === "string" ? sequence : DEFAULT_SEQUENCE_CSV;
}

async function persist(): Promise<void> {
  const speed = Number.parseFloat(speedInput.value.trim());
  const skipToSeconds = Number.parseFloat(skipToInput.value.trim());
  if (!isValidSpeed(speed) || !isValidSkipToSeconds(skipToSeconds)) return;

  await chrome.storage.local.set({
    [DEFAULT_SPEED_KEY]: speed,
    [DEFAULT_SKIP_KEY]: skipToSeconds,
    [DEFAULT_SEQUENCE_KEY]: sequenceInput.value.trim(),
  });
}

function schedulePersist(): void {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    void persist();
  }, 250);
}

for (const el of [speedInput, skipToInput, sequenceInput]) {
  el.addEventListener("input", schedulePersist);
  el.addEventListener("change", () => {
    clearTimeout(persistTimer);
    void persist();
  });
}

void load();