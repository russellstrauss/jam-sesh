import type { MusicBrainzTrack } from '../store/albumStore';
import type { TabResult } from '../api/backend';

export interface TrackWithTabs {
  track: MusicBrainzTrack;
  tabs: TabResult[] | null;
  loading: boolean;
}

interface TrackListProps {
  tracks: TrackWithTabs[];
  selectedIndex: number | null;
  onSelectTrack: (index: number) => void;
  getTrackKey: (track: MusicBrainzTrack) => string;
}

export function TrackList({
  tracks,
  selectedIndex,
  onSelectTrack,
  getTrackKey,
}: TrackListProps) {
  return (
    <ul className="track-list">
      {tracks.map((item, index) => {
        const { track, tabs, loading } = item;
        const hasChords = tabs != null && tabs.length > 0;
        const disabled = !loading && !hasChords;
        const key = getTrackKey(track);
        return (
          <li key={key} className={selectedIndex === index ? 'selected' : ''}>
            <button
              type="button"
              className={`track-item ${disabled ? 'disabled' : ''}`}
              onClick={() => !disabled && onSelectTrack(index)}
              disabled={disabled}
              title={disabled ? 'No chord charts available' : undefined}
            >
              <span className="track-position">{track.position}</span>
              <span className="track-title">{track.title}</span>
              {loading && <span className="track-status">Loading…</span>}
              {!loading && hasChords && (
                <span className="track-status">{tabs.length} version(s)</span>
              )}
              {!loading && disabled && (
                <span className="track-status">No chords</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
