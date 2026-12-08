export const PROGRESS_KEY = 'sprout-learning:progress:v1';
export const SETTINGS_KEY = 'sprout-learning:settings:v1';
export const LESSON_KEY = 'sprout-learning:lesson:v1:';
const ROUND_SIZE = 10;

function read(storage, key) {
  try { return JSON.parse(storage.getItem(key)); } catch { return null; }
}

function write(storage, key, value) {
  try { storage.setItem(key, JSON.stringify(value)); } catch { /* Practice still works in memory. */ }
}

export function createProgress(storage) {
  if (!storage) {
    try { storage = globalThis.localStorage; } catch { /* Use in-memory progress. */ }
  }
  const storedSettings = read(storage, SETTINGS_KEY);
  const settings = {
    voice: storedSettings?.voice !== false,
    effects: storedSettings?.effects !== false,
    volume: Number.isFinite(storedSettings?.volume) ? Math.min(1, Math.max(0, storedSettings.volume)) : 0.92
  };
  const stored = read(storage, PROGRESS_KEY);
  const counts = new Map(Object.entries(stored ?? {}).filter(([, count]) => Number.isSafeInteger(count) && count > 0));

  function summary() {
    const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
    return { total, rounds: Math.floor(total / ROUND_SIZE), inRound: total % ROUND_SIZE };
  }

  return {
    roundSize: ROUND_SIZE,
    settings,
    summary,
    totalFor(activity) { return counts.get(activity) ?? 0; },
    loadLesson(activity) { return read(storage, LESSON_KEY + activity); },
    saveLesson(activity, value) { write(storage, LESSON_KEY + activity, value); },
    setSetting(key, enabled) {
      if (!Object.hasOwn(settings, key)) return;
      if (key === 'volume' && !Number.isFinite(enabled)) return;
      settings[key] = key === 'volume' ? Math.min(1, Math.max(0, enabled)) : Boolean(enabled);
      write(storage, SETTINGS_KEY, settings);
    },
    record(activity) {
      counts.set(activity, (counts.get(activity) ?? 0) + 1);
      write(storage, PROGRESS_KEY, Object.fromEntries(counts));
      const result = summary();
      return { ...result, roundComplete: result.inRound === 0 };
    }
  };
}
