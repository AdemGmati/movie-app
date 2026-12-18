import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import AppLoadingScreen from '@/components/app-loading-screen';
import type { CatalogTitle, TrackedTitle, WatchCategory, WatchStatus } from '@/types/watchlist';

type EpisodeUndo = { titleId: string; previous: TrackedTitle } | null;

type WatchlistContextValue = {
  catalog: CatalogTitle[];
  categories: WatchCategory[];
  trackedTitles: TrackedTitle[];
  episodeUndo: EpisodeUndo;
  getTracking: (titleId: string) => TrackedTitle | undefined;
  saveTracking: (title: CatalogTitle, status: WatchStatus, categories: string[], favorite: boolean) => void;
  createCategory: (name: string) => WatchCategory | null;
  deleteCategory: (categoryId: string) => void;
  removeTitleFromWatchlist: (titleId: string) => void;
  incrementEpisode: (titleId: string) => void;
  toggleEpisode: (titleId: string, season: number, episode: number, markEarlier?: boolean) => void;
  selectSeason: (titleId: string, season: number) => void;
  markTitleWatched: (titleId: string) => void;
  unmarkTitleWatched: (titleId: string) => void;
  undoEpisode: () => void;
};

const WatchlistContext = createContext<WatchlistContextValue | null>(null);
const WATCHLIST_KEY = 'watchlog.watchlist';

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [catalog, setCatalog] = useState<CatalogTitle[]>([]);
  const [trackedTitles, setTrackedTitles] = useState<TrackedTitle[]>([]);
  const [categories, setCategories] = useState<WatchCategory[]>([]);
  const [episodeUndo, setEpisodeUndo] = useState<EpisodeUndo>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(WATCHLIST_KEY).then((stored) => {
      if (!active) return;
      if (stored) {
        const data = JSON.parse(stored) as { catalog?: CatalogTitle[]; trackedTitles?: TrackedTitle[]; categories?: WatchCategory[] };
        setCatalog(Array.isArray(data.catalog) ? data.catalog : []);
        setTrackedTitles(Array.isArray(data.trackedTitles) ? data.trackedTitles : []);
        setCategories(Array.isArray(data.categories) ? data.categories : []);
      }
    }).catch(() => undefined).finally(() => {
      if (active) setHydrated(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify({ catalog, trackedTitles, categories })).catch(() => undefined);
  }, [catalog, trackedTitles, categories, hydrated]);

  const getTracking = useCallback(
    (titleId: string) => trackedTitles.find((item) => item.titleId === titleId),
    [trackedTitles],
  );

  const saveTracking = useCallback(
    (title: CatalogTitle, status: WatchStatus, selectedCategories: string[], favorite: boolean) => {
      const titleId = title.id;
      setCatalog((current) => current.some((item) => item.id === title.id)
        ? current.map((item) => item.id === title.id ? { ...item, ...title } : item)
        : [...current, title]);
      setTrackedTitles((current) => {
        const existing = current.find((item) => item.titleId === titleId);
        if (existing) {
          return current.map((item) =>
            item.titleId === titleId ? { ...item, status, categories: selectedCategories, favorite } : item,
          );
        }
        return [
          ...current,
          {
            titleId,
            status,
            currentSeason: 1,
            watchedEpisodes: 0,
            categories: selectedCategories,
            favorite,
          },
        ];
      });
      setEpisodeUndo(null);
    },
    [],
  );

  const createCategory = useCallback(
    (rawName: string) => {
      const name = rawName.trim();
      if (!name) return null;
      const existing = categories.find((category) => category.name.toLocaleLowerCase() === name.toLocaleLowerCase());
      if (existing) return existing;
      const category = { id: `category-${Date.now()}`, name };
      setCategories((current) => [...current, category]);
      return category;
    },
    [categories],
  );

  const deleteCategory = useCallback((categoryId: string) => {
    const removedTitleIds = new Set(trackedTitles.filter((item) => item.categories.includes(categoryId)).map((item) => item.titleId));
    setCategories((current) => current.filter((category) => category.id !== categoryId));
    setTrackedTitles((current) => current.filter((item) => !removedTitleIds.has(item.titleId)));
    setCatalog((current) => current.filter((title) => !removedTitleIds.has(title.id)));
    setEpisodeUndo(null);
  }, [trackedTitles]);

  const removeTitleFromWatchlist = useCallback((titleId: string) => {
    setTrackedTitles((current) => current.filter((item) => item.titleId !== titleId));
    setCatalog((current) => current.filter((title) => title.id !== titleId));
    setEpisodeUndo(null);
  }, []);

  const incrementEpisode = useCallback(
    (titleId: string) => {
      const current = trackedTitles.find((item) => item.titleId === titleId);
      const title = catalog.find((item) => item.id === titleId);
      if (!current || !title || title.kind !== 'series') return;
      const maxEpisodes = title.episodeCount ?? Number.MAX_SAFE_INTEGER;
      const seasonEpisodes = current.watchedEpisodesBySeason?.[current.currentSeason] ?? [];
      const nextEpisode = Array.from({ length: maxEpisodes }, (_, i) => i + 1).find((number) => !seasonEpisodes.includes(number));
      if (!nextEpisode) return;
      setEpisodeUndo({ titleId, previous: { ...current, categories: [...current.categories], watchedEpisodesBySeason: { ...current.watchedEpisodesBySeason } } });
      setTrackedTitles((items) =>
        items.map((item) =>
          item.titleId === titleId
            ? { ...item, status: 'watching', watchedEpisodes: item.watchedEpisodes + 1, watchedEpisodesBySeason: { ...item.watchedEpisodesBySeason, [item.currentSeason]: [...seasonEpisodes, nextEpisode] } }
            : item,
        ),
      );
    },
    [catalog, trackedTitles],
  );

  const toggleEpisode = useCallback((titleId: string, season: number, episode: number, markEarlier = false) => {
    setTrackedTitles((items) => items.map((item) => {
      if (item.titleId !== titleId) return item;
      const bySeason = item.watchedEpisodesBySeason ?? {};
      const watched = bySeason[season] ?? [];
      const next = watched.includes(episode)
        ? watched.filter((number) => number !== episode)
        : [...new Set([...watched, ...(markEarlier ? Array.from({ length: episode }, (_, i) => i + 1) : []), episode])].sort((a, b) => a - b);
      const updated = { ...bySeason, [season]: next };
      const totalWatched = Object.values(updated).reduce((total, episodes) => total + episodes.length, 0);
      return { ...item, status: 'watching', currentSeason: season, watchedEpisodes: totalWatched, watchedEpisodesBySeason: updated };
    }));
    setEpisodeUndo(null);
  }, []);

  const selectSeason = useCallback((titleId: string, season: number) => {
    setTrackedTitles((items) => items.map((item) => item.titleId === titleId ? { ...item, currentSeason: season } : item));
  }, []);

  const markTitleWatched = useCallback((titleId: string) => {
    setTrackedTitles((items) => items.map((item) => item.titleId === titleId ? { ...item, status: 'watched' } : item));
    setEpisodeUndo(null);
  }, []);

  const unmarkTitleWatched = useCallback((titleId: string) => {
    const title = catalog.find((item) => item.id === titleId);
    setTrackedTitles((items) => items.map((item) => item.titleId === titleId
      ? { ...item, status: title?.kind === 'series' ? 'watching' : 'want' }
      : item));
  }, [catalog]);

  const undoEpisode = useCallback(() => {
    if (!episodeUndo) return;
    setTrackedTitles((items) => items.map((item) => (item.titleId === episodeUndo.titleId ? episodeUndo.previous : item)));
    setEpisodeUndo(null);
  }, [episodeUndo]);

  const value = useMemo(
    () => ({ catalog, categories, trackedTitles, episodeUndo, getTracking, saveTracking, createCategory, deleteCategory, removeTitleFromWatchlist, incrementEpisode, toggleEpisode, selectSeason, markTitleWatched, unmarkTitleWatched, undoEpisode }),
    [catalog, categories, trackedTitles, episodeUndo, getTracking, saveTracking, createCategory, deleteCategory, removeTitleFromWatchlist, incrementEpisode, toggleEpisode, selectSeason, markTitleWatched, unmarkTitleWatched, undoEpisode],
  );

  return <WatchlistContext.Provider value={value}>{hydrated ? children : <AppLoadingScreen />}</WatchlistContext.Provider>;
}

export function useWatchlist() {
  const value = useContext(WatchlistContext);
  if (!value) throw new Error('useWatchlist must be used inside WatchlistProvider');
  return value;
}
