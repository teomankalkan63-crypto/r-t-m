export interface ClassicSong {
  title: string;
  artist: string;
  year: number;
  era: string;
}

export const CLASSIC_SONGS: ClassicSong[] = [
  { title: 'Gülpembe', artist: 'Barış Manço', year: 1981, era: 'Anadolu Rock' },
  { title: 'Dönence', artist: 'Barış Manço', year: 1981, era: 'Anadolu Rock' },
  { title: 'Tamirci Çırağı', artist: 'Cem Karaca', year: 1975, era: 'Anadolu Rock' },
  { title: 'Ceviz Ağacı', artist: 'Cem Karaca', year: 1987, era: 'Türkçe Rock' },
  { title: 'Ele Güne Karşı', artist: 'MFÖ', year: 1984, era: 'Türkçe Pop' },
  { title: 'Sarı Laleler', artist: 'MFÖ', year: 2006, era: 'Türkçe Pop' },
  { title: 'Gülümse', artist: 'Sezen Aksu', year: 1991, era: 'Türkçe Pop' },
  { title: 'Tükeneceğiz', artist: 'Sezen Aksu', year: 1984, era: 'Türkçe Pop' },
  { title: 'Firuze', artist: 'Sezen Aksu', year: 1982, era: 'Klasik Pop' },
  { title: 'Şımarık', artist: 'Tarkan', year: 1997, era: '90’lar Pop' },
  { title: 'Akdeniz Akşamları', artist: 'Haluk Levent', year: 1993, era: 'Türkçe Rock' },
  { title: 'Yalnızlık Senfonisi', artist: 'Sertab Erener', year: 1993, era: '90’lar Pop' },
  { title: 'Bohemian Rhapsody', artist: 'Queen', year: 1975, era: 'Klasik Rock' },
  { title: 'Here Comes the Sun', artist: 'The Beatles', year: 1969, era: 'Klasik Pop/Rock' },
  { title: 'Let It Be', artist: 'The Beatles', year: 1970, era: 'Klasik Rock' },
  { title: 'Billie Jean', artist: 'Michael Jackson', year: 1982, era: '80’ler Pop' },
  { title: 'Wish You Were Here', artist: 'Pink Floyd', year: 1975, era: 'Progressive Rock' },
  { title: 'Fly Me to the Moon', artist: 'Frank Sinatra', year: 1964, era: 'Caz Klasiği' },
  { title: 'Isn’t She Lovely', artist: 'Stevie Wonder', year: 1976, era: 'Soul' },
  { title: 'Dancing Queen', artist: 'ABBA', year: 1976, era: 'Disko Pop' },
  { title: 'Three Little Birds', artist: 'Bob Marley', year: 1977, era: 'Reggae' },
  { title: 'Hotel California', artist: 'Eagles', year: 1976, era: 'Klasik Rock' },
  { title: 'Imagine', artist: 'John Lennon', year: 1971, era: 'Klasik' },
  { title: 'What a Wonderful World', artist: 'Louis Armstrong', year: 1967, era: 'Caz' },
  { title: 'La Vie en Rose', artist: 'Édith Piaf', year: 1947, era: 'Chanson' },
  { title: 'Africa', artist: 'Toto', year: 1982, era: '80’ler Rock' },
  { title: 'Dreams', artist: 'Fleetwood Mac', year: 1977, era: 'Soft Rock' },
  { title: 'Superstition', artist: 'Stevie Wonder', year: 1972, era: 'Funk/Soul' },
  { title: 'Bitter Sweet Symphony', artist: 'The Verve', year: 1997, era: '90’lar Alternatif' },
  { title: 'Clocks', artist: 'Coldplay', year: 2002, era: '2000’ler Rock' },
  { title: 'Sultans of Swing', artist: 'Dire Straits', year: 1978, era: 'Klasik Rock' },
  { title: 'Ain’t No Sunshine', artist: 'Bill Withers', year: 1971, era: 'Soul' },
];

export function pickSongForDate(dateKey: string, offset = 0): ClassicSong {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const idx = (hash + Math.abs(offset)) % CLASSIC_SONGS.length;
  return CLASSIC_SONGS[idx];
}

export function getSongSearchUrl(song: ClassicSong): string {
  const q = encodeURIComponent(`${song.artist} ${song.title}`);
  return `https://www.youtube.com/results?search_query=${q}`;
}

export interface SongPreview {
  previewUrl: string | null;
  artworkUrl: string | null;
}

const previewCache = new Map<string, SongPreview>();

export async function fetchSongPreview(song: ClassicSong): Promise<SongPreview> {
  const term = `${song.artist} ${song.title}`;
  const key = term.toLowerCase();
  const cached = previewCache.get(key);
  if (cached) return cached;

  // 1) Try same-origin Express proxy first (avoids CORS issues on web)
  try {
    const res = await fetch(`/api/music/preview?q=${encodeURIComponent(term)}`);
    if (res.ok) {
      const data = (await res.json()) as Partial<SongPreview>;
      const result: SongPreview = {
        previewUrl:
          typeof data.previewUrl === 'string' && data.previewUrl.startsWith('https://')
            ? data.previewUrl
            : null,
        artworkUrl:
          typeof data.artworkUrl === 'string' && data.artworkUrl.startsWith('https://')
            ? data.artworkUrl
            : null,
      };
      if (result.previewUrl) {
        previewCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Fall through to direct iTunes Search API (useful inside standalone Capacitor APK)
  }

  // 2) Fallback directly to public iTunes Search API
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=5&country=TR`
    );
    if (res.ok) {
      const json = (await res.json()) as {
        results?: { previewUrl?: string; artworkUrl100?: string }[];
      };
      const match = (json.results ?? []).find(
        (r) => typeof r.previewUrl === 'string' && r.previewUrl.startsWith('https://')
      );
      const result: SongPreview = {
        previewUrl: match?.previewUrl ?? null,
        artworkUrl:
          typeof match?.artworkUrl100 === 'string' && match.artworkUrl100.startsWith('https://')
            ? match.artworkUrl100
            : null,
      };
      previewCache.set(key, result);
      return result;
    }
  } catch {
    // Network unavailable
  }

  return { previewUrl: null, artworkUrl: null };
}
