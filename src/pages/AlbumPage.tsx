import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAlbumStore, type MusicBrainzTrack } from '../store/albumStore';
import { useAlbumTracks } from '../hooks/useAlbumTracks';
import { searchTabs, getTabContent, checkChordApiHealth, type TabResult } from '../api/backend';
import {
  getVersionPreference,
  setVersionPreference,
  buildTrackKey,
} from '../hooks/useVersionPreference';
import { TrackList, type TrackWithTabs } from '../components/TrackList';
import { ChordViewer } from '../components/ChordViewer';
import { VersionSwitcher } from '../components/VersionSwitcher';
import { AutoScrollControls } from '../components/AutoScrollControls';

export function AlbumPage() {
  const navigate = useNavigate();
  const selectedAlbum = useAlbumStore((s) => s.selectedAlbum);
  const setSelectedAlbum = useAlbumStore((s) => s.setSelectedAlbum);
  const tracks = useAlbumTracks(selectedAlbum?.release ?? null);

  const [trackData, setTrackData] = useState<TrackWithTabs[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [chordContent, setChordContent] = useState<string>('');
  const [chordType, setChordType] = useState<'html' | 'text'>('text');
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(50);
  const [chordApiReachable, setChordApiReachable] = useState<boolean | null>(null);

  const artist = selectedAlbum?.artist;
  const release = selectedAlbum?.release;

  const getTrackKey = useCallback(
    (track: MusicBrainzTrack) => {
      if (!artist || !release) return '';
      const id = track.recording?.id ?? String(track.position);
      return buildTrackKey(artist.id, release.id, id);
    },
    [artist, release]
  );

  useEffect(() => {
    if (!selectedAlbum || !tracks.length) return;
    setChordApiReachable(null);
    setTrackData(
      tracks.map((track) => ({
        track,
        tabs: null,
        loading: true,
      }))
    );
    setSelectedIndex(null);
    setChordContent('');
  }, [selectedAlbum?.release?.id, tracks]);

  useEffect(() => {
    if (!artist || !tracks.length || trackData.length === 0) return;
    let cancelled = false;
    checkChordApiHealth().then((ok) => {
      if (!cancelled) setChordApiReachable(ok);
    });
    const run = async () => {
      const artistName = artist.name;
      const next = await Promise.all(
        tracks.map(async (track) => {
          if (cancelled) return { track, tabs: null as TabResult[] | null, loading: false };
          try {
            const { tabs } = await searchTabs(artistName, track.title);
            if (cancelled) return { track, tabs: null, loading: false };
            return { track, tabs, loading: false };
          } catch {
            return { track, tabs: [] as TabResult[], loading: false };
          }
        })
      );
      if (!cancelled) setTrackData(next);
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [artist?.id, artist?.name, tracks, trackData.length]);

  const currentTrack = selectedIndex != null ? trackData[selectedIndex] : null;
  const currentTabs = currentTrack?.tabs ?? [];
  const preferredTabId = currentTrack
    ? getVersionPreference(getTrackKey(currentTrack.track))
    : null;
  const effectiveTabId =
    preferredTabId && currentTabs.some((t) => t.id === preferredTabId)
      ? preferredTabId
      : currentTabs[0]?.id ?? null;
  const selectedTab = currentTabs.find((t) => t.id === effectiveTabId);

  const loadContent = useCallback(async (tab: TabResult) => {
    try {
      const { content, type } = await getTabContent(tab.url);
      setChordContent(content);
      setChordType(type);
    } catch {
      setChordContent('Failed to load chord chart.');
      setChordType('text');
    }
  }, []);

  useEffect(() => {
    if (selectedTab) loadContent(selectedTab);
    else setChordContent('');
  }, [selectedTab?.id, loadContent]);

  const handleSelectTrack = useCallback(
    (index: number) => {
      setSelectedIndex(index);
    },
    []
  );

  const handleSelectVersion = useCallback(
    (tabId: string) => {
      if (!currentTrack) return;
      setVersionPreference(getTrackKey(currentTrack.track), tabId);
      const tab = currentTabs.find((t) => t.id === tabId);
      if (tab) loadContent(tab);
    },
    [currentTrack, currentTabs, getTrackKey, loadContent]
  );

  const handleBack = useCallback(() => {
    setSelectedAlbum(null);
    navigate('/');
  }, [navigate, setSelectedAlbum]);

  if (!selectedAlbum) {
    navigate('/');
    return null;
  }

  const allLoadedNoChords =
    trackData.length > 0 &&
    !trackData.some((t) => t.loading) &&
    trackData.every((t) => !t.tabs?.length);

  return (
    <div className="album-page">
      {chordApiReachable === false && allLoadedNoChords && (
        <p className="chord-api-unreachable">
          Chord server isn’t running. Start it from the project root: <code>npm run dev</code>
        </p>
      )}
      <header className="album-header">
        <button type="button" className="back-btn" onClick={handleBack}>
          ← Back to search
        </button>
        <div className="album-info">
          {selectedAlbum.coverUrl && (
            <img
              src={selectedAlbum.coverUrl}
              alt=""
              className="album-cover"
            />
          )}
          <div>
            <h1 className="album-title">{release?.title}</h1>
            <p className="album-artist">{artist?.name}</p>
          </div>
        </div>
      </header>
      <div className="album-layout">
        <aside className="track-sidebar">
          <TrackList
            tracks={trackData}
            selectedIndex={selectedIndex}
            onSelectTrack={handleSelectTrack}
            getTrackKey={getTrackKey}
          />
        </aside>
        <main className="viewer-main">
          <div className="viewer-toolbar">
            <VersionSwitcher
              tabs={currentTabs}
              selectedTabId={effectiveTabId}
              onSelect={handleSelectVersion}
              disabled={!currentTrack}
            />
            <AutoScrollControls
              enabled={autoScroll}
              speed={scrollSpeed}
              onToggle={setAutoScroll}
              onSpeedChange={setScrollSpeed}
            />
          </div>
          <ChordViewer
            content={chordContent}
            type={chordType}
            autoScroll={autoScroll}
            speed={scrollSpeed}
          />
        </main>
      </div>
    </div>
  );
}
