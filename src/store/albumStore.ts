import { create } from 'zustand';

export interface MusicBrainzArtist {
  id: string;
  name: string;
  'sort-name'?: string;
}

export interface MusicBrainzTrack {
  id: string;
  position: number;
  title: string;
  length?: number;
  recording?: { id: string };
}

export interface MusicBrainzRelease {
  id: string;
  title: string;
  date?: string;
  'artist-credit'?: Array<{ name: string; artist?: { id: string } }>;
  media?: Array<{
    position: number;
    'track-count': number;
    track?: MusicBrainzTrack[];
    tracks?: MusicBrainzTrack[];
  }>;
}

export interface AlbumSelection {
  artist: MusicBrainzArtist;
  release: MusicBrainzRelease;
  coverUrl: string | null;
}

interface AlbumState {
  selectedAlbum: AlbumSelection | null;
  setSelectedAlbum: (album: AlbumSelection | null) => void;
}

export const useAlbumStore = create<AlbumState>((set) => ({
  selectedAlbum: null,
  setSelectedAlbum: (selectedAlbum) => set({ selectedAlbum }),
}));
