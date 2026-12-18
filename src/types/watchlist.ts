export type TitleKind = 'movie' | 'series';
export type WatchStatus = 'want' | 'watching' | 'watched';

export type CatalogTitle = {
  id: string;
  name: string;
  year: number;
  kind: TitleKind;
  /** Episode count, when returned by TMDB. */
  episodeCount?: number;
  tmdbId?: number;
  source?: 'tmdb';
  overview?: string;
  posterUrl?: string;
  rating?: number;
  releaseDate?: string;
};

export type TrackedTitle = {
  titleId: string;
  status: WatchStatus;
  currentSeason: number;
  watchedEpisodes: number;
  categories: string[];
  favorite: boolean;
  watchedEpisodesBySeason?: Record<number, number[]>;
};

export type WatchCategory = {
  id: string;
  name: string;
};
