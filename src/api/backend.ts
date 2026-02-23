const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export async function checkChordApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

export interface TabResult {
  id: string;
  url: string;
  title: string;
  rating: number;
  type: 'chords' | 'tab' | 'official';
}

export interface SearchTabsResponse {
  tabs: TabResult[];
}

export async function searchTabs(artist: string, song: string): Promise<SearchTabsResponse> {
  const params = new URLSearchParams({ artist, song });
  const res = await fetch(`${API_BASE}/tabs?${params}`);
  if (!res.ok) throw new Error(`Tabs API: ${res.status}`);
  return res.json() as Promise<SearchTabsResponse>;
}

export interface TabContentResponse {
  content: string;
  type: 'html' | 'text';
}

export async function getTabContent(url: string): Promise<TabContentResponse> {
  const res = await fetch(`${API_BASE}/tab?${new URLSearchParams({ url })}`);
  if (!res.ok) throw new Error(`Tab content API: ${res.status}`);
  return res.json() as Promise<TabContentResponse>;
}
