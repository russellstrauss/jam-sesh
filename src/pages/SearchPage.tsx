import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchArtists, getReleasesByArtist, fetchCoverArtUrl } from '../api/musicbrainz';
import type { MusicBrainzArtist, MusicBrainzRelease } from '../store/albumStore';
import { useAlbumStore } from '../store/albumStore';

export function SearchPage() {
  const navigate = useNavigate();
  const setSelectedAlbum = useAlbumStore((s) => s.setSelectedAlbum);
  const [query, setQuery] = useState('');
  const [artists, setArtists] = useState<MusicBrainzArtist[]>([]);
  const [releases, setReleases] = useState<MusicBrainzRelease[]>([]);
  const [selectedArtist, setSelectedArtist] = useState<MusicBrainzArtist | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    setError(null);
    setLoading(true);
    setReleases([]);
    setSelectedArtist(null);
    try {
      const result = await searchArtists(query.trim());
      const list = result.artists ?? [];
      setArtists(
        list.map((a) => ({
          id: a.id,
          name: a.name,
          'sort-name': a['sort-name'],
        }))
      );
      if (list.length === 0) setError('No artists found.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed');
      setArtists([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleSelectArtist = useCallback(async (artist: MusicBrainzArtist) => {
    setSelectedArtist(artist);
    setError(null);
    setLoading(true);
    setReleases([]);
    try {
      const result = await getReleasesByArtist(artist.id);
      const list = result.releases ?? [];
      const normalized = list
        .map((r) => ({
          ...r,
          media: r.media?.map((m) => ({
            ...m,
            track: m.track ?? m.tracks ?? [],
          })),
        }))
        .filter((r) => r.media?.some((m) => m.track?.length));

      const byGroup = new Map<string, (typeof normalized)[0]>();
      for (const r of normalized) {
        const key = r['release-group']?.id ?? `${r.title}\t${r.date ?? ''}`;
        const existing = byGroup.get(key);
        const rDate = r.date ?? '';
        const exDate = existing?.date ?? '';
        const preferR = !existing || (rDate && (!exDate || rDate < exDate));
        if (preferR) byGroup.set(key, r);
      }
      const withTracks = [...byGroup.values()]
        .sort((a, b) => {
          const dateA = a.date ?? '';
          const dateB = b.date ?? '';
          return dateB.localeCompare(dateA);
        })
        .slice(0, 50) as MusicBrainzRelease[];
      setReleases(withTracks);
      if (list.length === 0) setError('No albums found for this artist.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load albums');
      setReleases([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSelectAlbum = useCallback(
    async (release: MusicBrainzRelease) => {
      if (!selectedArtist) return;
      setLoading(true);
      try {
        const coverUrl = await fetchCoverArtUrl(release.id);
        setSelectedAlbum({
          artist: selectedArtist,
          release,
          coverUrl,
        });
        navigate('/album');
      } catch {
        setSelectedAlbum({
          artist: selectedArtist,
          release,
          coverUrl: null,
        });
        navigate('/album');
      } finally {
        setLoading(false);
      }
    },
    [selectedArtist, setSelectedAlbum, navigate]
  );

  return (
    <div className="search-page">
      <header className="search-header">
        <h1>Jam Sesh</h1>
        <p className="tagline">Chords for the whole album</p>
      </header>
      <div className="search-box">
        <input
          type="text"
          placeholder="Search artist..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button type="button" onClick={handleSearch} disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>
      {error && <p className="search-error">{error}</p>}
      {artists.length > 0 && !selectedArtist && (
        <ul className="artist-list">
          {artists.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => handleSelectArtist(a)}>
                {a.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {selectedArtist && (
        <>
          <p className="selected-artist">Albums by {selectedArtist.name}</p>
          <button
            type="button"
            className="back-artist"
            onClick={() => {
              setSelectedArtist(null);
              setReleases([]);
            }}
          >
            Change artist
          </button>
          {releases.length === 0 && !loading && (
            <p className="no-results">No albums with track lists found.</p>
          )}
          <ul className="album-list">
            {releases.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="album-card"
                  onClick={() => handleSelectAlbum(r)}
                  disabled={loading}
                >
                  <span className="album-title">{r.title}</span>
                  {r.date && <span className="album-date">{r.date}</span>}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
