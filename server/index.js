const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const { fetchChords } = require('ultimate-guitar');

const app = express();
const PORT = process.env.PORT || 3001;

// Browser-like headers to avoid UG 403 (they block default axios User-Agent)
const UG_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  Referer: 'https://www.ultimate-guitar.com/',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
};

async function searchUgWithBrowserHeaders(song, artist) {
  const url = `https://www.ultimate-guitar.com/search.php?title=${encodeURIComponent(song)}&view_state=advanced`;
  const { data } = await axios.get(url, {
    headers: UG_HEADERS,
    timeout: 12000,
    maxRedirects: 3,
    validateStatus: (s) => s === 200,
  });
  const $ = cheerio.load(data);
  const dataContent = $("div[class='js-store']").attr('data-content');
  if (!dataContent) return [];
  const store = JSON.parse(dataContent);
  let value = store?.store?.page?.data?.results;
  if (!Array.isArray(value)) return [];
  value = value.filter((r) => r && r.type && String(r.type).toLowerCase() !== 'pro');
  value = value.filter((r) => r && r.marketing_type === undefined);
  if (artist && artist.trim()) {
    const escaped = artist.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'i');
    value = value.filter((r) => r.artist_name && re.test(r.artist_name));
  }
  return value;
}

function toTabs(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r) => r && (r.tab_url || r.id))
    .map((r) => {
      const typeStr = (r.type || '').toLowerCase();
      const isChords = typeStr.includes('chord') || typeStr.includes('ukulele') || typeStr === 'chords' || typeStr.includes('tab');
      return {
        id: String(r.id),
        url: r.tab_url || `https://tabs.ultimate-guitar.com/tab/${(r.artist_name || '').toLowerCase().replace(/\s+/g, '-')}/${(r.song_name || '').toLowerCase().replace(/\s+/g, '-')}-chords-${r.id}`,
        title: `${r.type || 'Chords'}${r.version ? ` (v${r.version})` : ''}`,
        rating: typeof r.rating === 'number' ? r.rating : parseFloat(r.rating) || 0,
        type: isChords ? 'chords' : 'tab',
      };
    })
    .sort((a, b) => b.rating - a.rating);
}

app.use(cors({ origin: true }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));

// GET /tabs?artist=...&song=... -> list of tab results (id, url, title, rating, type), sorted by rating desc
app.get('/tabs', async (req, res) => {
  const artist = req.query.artist;
  const song = req.query.song;
  if (!song || !artist) {
    return res.status(400).json({ error: 'Missing artist or song' });
  }
  try {
    const raw = await searchUgWithBrowserHeaders(song, artist);
    const tabs = toTabs(raw);
    res.json({ tabs });
  } catch (err) {
    console.error('Chord search error', err.message || err);
    res.status(500).json({ error: 'Search failed', tabs: [] });
  }
});

// Fetch tab page with browser headers and extract chord text (avoids 403)
async function fetchTabContentWithBrowserHeaders(tabUrl) {
  const { data } = await axios.get(tabUrl, {
    headers: UG_HEADERS,
    timeout: 12000,
    maxRedirects: 3,
    validateStatus: (s) => s === 200,
  });
  const $ = cheerio.load(data);
  const dataContent = $("div[class='js-store']").attr('data-content');
  if (dataContent) {
    const store = JSON.parse(dataContent);
    const tabView = store?.store?.page?.data?.tab_view;
    if (tabView?.wiki_tab?.content) return tabView.wiki_tab.content;
    if (tabView?.content) return tabView.content;
  }
  const pre = $('pre.js-tab-content').first().text();
  if (pre && pre.trim()) return pre.trim();
  const chordSheet = $('.chordsheet, [data-content]').first().text();
  if (chordSheet && chordSheet.trim()) return chordSheet.trim();
  return null;
}

// GET /tab?url=... -> raw tab content (text)
app.get('/tab', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ error: 'Missing url' });
  try {
    let content = null;
    try {
      content = await fetchTabContentWithBrowserHeaders(url);
    } catch (e) {
      // ignore
    }
    if (!content) {
      const result = await fetchChords(url);
      if (result.status !== 200 || result.response == null) {
        return res.status(404).json({ error: 'Tab not found' });
      }
      content = typeof result.response === 'string' ? result.response : String(result.response);
    }
    res.json({ content, type: 'text' });
  } catch (err) {
    console.error('Tab fetch error', err.message || err);
    res.status(500).json({ error: 'Failed to fetch tab' });
  }
});

app.listen(PORT, () => {
  console.log(`Jam Sesh API at http://localhost:${PORT}`);
});
