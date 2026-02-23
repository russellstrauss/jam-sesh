const STORAGE_KEY = 'jam-sesh-version-prefs';

export type TrackKey = string;

function loadPrefs(): Record<TrackKey, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<TrackKey, string>;
  } catch {
    return {};
  }
}

function savePrefs(prefs: Record<TrackKey, string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

export function getVersionPreference(trackKey: TrackKey): string | null {
  return loadPrefs()[trackKey] ?? null;
}

export function setVersionPreference(trackKey: TrackKey, tabId: string) {
  const prefs = loadPrefs();
  prefs[trackKey] = tabId;
  savePrefs(prefs);
}

export function useVersionPreference(trackKey: TrackKey) {
  return {
    get: () => getVersionPreference(trackKey),
    set: (tabId: string) => setVersionPreference(trackKey, tabId),
  };
}

export function buildTrackKey(artistId: string, releaseId: string, recordingIdOrPosition: string): TrackKey {
  return `${artistId}|${releaseId}|${recordingIdOrPosition}`;
}
