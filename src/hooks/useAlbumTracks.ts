import { useMemo } from 'react';
import type { MusicBrainzRelease, MusicBrainzTrack } from '../store/albumStore';

export function useAlbumTracks(release: MusicBrainzRelease | null): MusicBrainzTrack[] {
  return useMemo(() => {
    if (!release?.media?.length) return [];
    const tracks: MusicBrainzTrack[] = [];
    for (const medium of release.media) {
      const trackList = medium.track ?? medium.tracks;
      if (trackList?.length) {
        for (const t of trackList) {
          tracks.push({ ...t, position: tracks.length + 1 });
        }
      }
    }
    return tracks;
  }, [release]);
}
