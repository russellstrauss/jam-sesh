const BASE = 'https://musicbrainz.org/ws/2';
const USER_AGENT = 'JamSesh/1.0 (https://github.com/jam-sesh)';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`MusicBrainz: ${res.status}`);
  return res.json() as Promise<T>;
}

export interface MusicBrainzArtistSearchResult {
  artists?: Array<{
    id: string;
    name: string;
    'sort-name'?: string;
  }>;
}

export interface MusicBrainzReleaseResult {
  releases?: Array<{
    id: string;
    title: string;
    date?: string;
    'release-group'?: { id: string };
    'artist-credit'?: Array<{ name: string; artist?: { id: string } }>;
    media?: Array<{
      position: number;
      'track-count': number;
      /** MusicBrainz JSON API uses "tracks" (plural); we accept both */
      track?: Array<{
        id: string;
        position: number;
        title: string;
        length?: number;
        recording?: { id: string };
      }>;
      tracks?: Array<{
        id: string;
        position: number;
        title: string;
        length?: number;
        recording?: { id: string };
      }>;
    }>;
  }>;
}

export async function searchArtists(query: string): Promise<MusicBrainzArtistSearchResult> {
  const q = encodeURIComponent(query);
  return fetchJson<MusicBrainzArtistSearchResult>(
    `${BASE}/artist?query=${q}&fmt=json&limit=20`
  );
}

export async function getReleasesByArtist(artistId: string): Promise<MusicBrainzReleaseResult> {
  return fetchJson<MusicBrainzReleaseResult>(
    `${BASE}/release?artist=${encodeURIComponent(artistId)}&fmt=json&limit=100&inc=recordings+media+release-groups&type=album&status=official`
  );
}

export function getCoverArtUrl(releaseId: string): string {
  return `https://coverartarchive.org/release/${releaseId}`;
}

export async function fetchCoverArtUrl(releaseId: string): Promise<string | null> {
  try {
    // Cover Art Archive CORS does not allow User-Agent; omit so browser request succeeds
    const res = await fetch(`https://coverartarchive.org/release/${releaseId}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { images?: Array<{ image: string }> };
    return data.images?.[0]?.image ?? null;
  } catch {
    return null;
  }
}
