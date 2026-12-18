import type { CatalogTitle, TitleKind } from '@/types/watchlist';

const API_ROOT = 'https://api.themoviedb.org/3';
const IMAGE_ROOT = 'https://image.tmdb.org/t/p/w342';

type TMDBSearchItem = {
  id: number;
  media_type?: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  number_of_episodes?: number;
};

type TMDBSearchResponse = { results?: TMDBSearchItem[] };
export type TMDBSeason = { season_number: number; episode_count: number; name: string };
type TMDBEndpoint = 'movie' | 'tv' | 'multi';
export type TMDBFilter = 'all' | TitleKind;

export class TMDBError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TMDBError';
  }
}

async function getTMDBResults<T = TMDBSearchResponse>(path: string, params: URLSearchParams, signal: AbortSignal): Promise<T> {
  const accessToken = process.env.EXPO_PUBLIC_TMDB_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    throw new TMDBError('Add your TMDB API Read Access Token to .env.local as EXPO_PUBLIC_TMDB_ACCESS_TOKEN.');
  }

  const response = await fetch(`${API_ROOT}/${path}?${params.toString()}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
    signal,
  });

  if (!response.ok) {
    if (response.status === 401) throw new TMDBError('TMDB rejected the access token. Check EXPO_PUBLIC_TMDB_ACCESS_TOKEN in .env.local.');
    if (response.status === 429) throw new TMDBError('TMDB is receiving too many requests. Please try again shortly.');
    throw new TMDBError(`TMDB request failed (${response.status}). Please try again.`);
  }

  return await response.json() as T;
}

export async function getTMDBSeasons(tmdbId: number, signal: AbortSignal): Promise<TMDBSeason[]> {
  const params = new URLSearchParams({ language: 'en-US' });
  const data = await getTMDBResults<{ seasons?: TMDBSeason[] }>(`tv/${tmdbId}`, params, signal);
  return (data.seasons ?? []).filter((season) => season.season_number > 0 && season.episode_count > 0);
}

function mapTitles(items: TMDBSearchItem[], endpoint: TMDBEndpoint): CatalogTitle[] {
  return items.flatMap((item) => {
    const kind: TitleKind | null = item.media_type === 'person'
      ? null
      : item.media_type === 'tv' || endpoint === 'tv'
        ? 'series'
        : item.media_type === 'movie' || endpoint === 'movie'
          ? 'movie'
          : null;
    const name = kind === 'series' ? item.name : item.title;
    if (!kind || !name) return [];

    const releaseDate = kind === 'series' ? item.first_air_date : item.release_date;
    const parsedYear = releaseDate ? Number.parseInt(releaseDate.slice(0, 4), 10) : 0;
    const posterUrl = item.poster_path ? `${IMAGE_ROOT}${item.poster_path}` : undefined;

    return [{
      id: `tmdb-${kind}-${item.id}`,
      tmdbId: item.id,
      source: 'tmdb',
      name,
      year: Number.isNaN(parsedYear) ? 0 : parsedYear,
      kind,
      overview: item.overview ?? '',
      posterUrl,
      rating: item.vote_average,
      releaseDate,
      episodeCount: kind === 'series' ? item.number_of_episodes : undefined,
    }];
  });
}

export async function searchTMDB(query: string, filter: TMDBFilter, signal: AbortSignal): Promise<CatalogTitle[]> {
  const endpoint: TMDBEndpoint = filter === 'movie' ? 'movie' : filter === 'series' ? 'tv' : 'multi';
  const params = new URLSearchParams({
    query: query.trim(),
    include_adult: 'false',
    language: 'en-US',
    page: '1',
  });
  const data = await getTMDBResults(`search/${endpoint}`, params, signal);
  return mapTitles(data.results ?? [], endpoint);
}

export async function getPopularTMDB(filter: TMDBFilter, signal: AbortSignal): Promise<CatalogTitle[]> {
  const endpoint: TMDBEndpoint = filter === 'series' ? 'tv' : 'movie';
  const params = new URLSearchParams({ language: 'en-US', page: '1' });
  const data = await getTMDBResults(`${endpoint}/popular`, params, signal);
  return mapTitles(data.results ?? [], endpoint).slice(0, 5);
}
