import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddTitleSheet, CategoryNameDialog, Pill, PosterPlaceholder, ScreenHeading, TitleAbout } from '@/components/movie-ui';
import { getTMDBSeasons, type TMDBSeason, TMDBError } from '@/services/tmdb';
import { useWatchlist } from '@/providers/watchlist-provider';
import { usePalette } from '@/providers/theme-provider';
import type { CatalogTitle, TrackedTitle, WatchStatus } from '@/types/watchlist';

export default function HomeScreen() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  const { catalog, categories, trackedTitles, getTracking, saveTracking, createCategory, toggleEpisode, selectSeason, markTitleWatched, unmarkTitleWatched } = useWatchlist();
  const [filter, setFilter] = useState('favorites');
  const [selectedTitle, setSelectedTitle] = useState<CatalogTitle | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [pendingEpisode, setPendingEpisode] = useState<{ titleId: string; season: number; episode: number } | null>(null);
  const [confirmUnwatched, setConfirmUnwatched] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [seasonResult, setSeasonResult] = useState<{ titleId: string; seasons: TMDBSeason[]; error: string } | null>(null);
  const insets = useSafeAreaInsets();

  const titles = useMemo(() => trackedTitles
    .filter((tracking) => filter === 'favorites' ? tracking.favorite : filter === 'all' || tracking.categories.includes(filter))
    .map((tracking) => ({ title: catalog.find((item) => item.id === tracking.titleId), tracking }))
    .filter((item): item is { title: CatalogTitle; tracking: TrackedTitle } => Boolean(item.title)), [catalog, trackedTitles, filter]);
  const tracking = selectedTitle ? getTracking(selectedTitle.id) : undefined;
  const seasons = selectedTitle && seasonResult?.titleId === selectedTitle.id ? seasonResult.seasons : [];
  const seasonError = selectedTitle && seasonResult?.titleId === selectedTitle.id ? seasonResult.error : '';
  const loadingSeasons = Boolean(selectedTitle?.kind === 'series' && selectedTitle.tmdbId && seasonResult?.titleId !== selectedTitle.id);
  const activeSeason = seasons.find((season) => season.season_number === selectedSeason);
  const watchedThisSeason = tracking?.watchedEpisodesBySeason?.[selectedSeason] ?? [];
  const allEpisodesWatched = Boolean(activeSeason && activeSeason.episode_count > 0 && watchedThisSeason.length >= activeSeason.episode_count);
  const allSeriesEpisodesWatched = seasons.length > 0 && seasons.every((season) => (tracking?.watchedEpisodesBySeason?.[season.season_number]?.length ?? 0) >= season.episode_count);
  const nextSeasonAfterCurrent = allEpisodesWatched ? seasons.find((season) => season.season_number > selectedSeason && (tracking?.watchedEpisodesBySeason?.[season.season_number]?.length ?? 0) < season.episode_count) : undefined;
  const firstIncompleteSeason = seasons.find((season) => (tracking?.watchedEpisodesBySeason?.[season.season_number]?.length ?? 0) < season.episode_count);
  const targetSeason = allEpisodesWatched ? nextSeasonAfterCurrent ?? firstIncompleteSeason : activeSeason;
  const targetEpisode = targetSeason ? Array.from({ length: targetSeason.episode_count }, (_, index) => index + 1).find((number) => !(tracking?.watchedEpisodesBySeason?.[targetSeason.season_number] ?? []).includes(number)) : undefined;
  const totalEpisodes = seasons.reduce((total, season) => total + season.episode_count, 0);

  const onPressEpisode = (episode: number) => {
    if (!selectedTitle) return;
    if (watchedThisSeason.includes(episode)) {
      toggleEpisode(selectedTitle.id, selectedSeason, episode);
      return;
    }
    const hasEarlierUnwatched = Array.from({ length: episode - 1 }, (_, index) => index + 1).some((number) => !watchedThisSeason.includes(number));
    if (hasEarlierUnwatched) setPendingEpisode({ titleId: selectedTitle.id, season: selectedSeason, episode });
    else toggleEpisode(selectedTitle.id, selectedSeason, episode);
  };

  const selectedId = selectedTitle?.id;
  const selectedTmdbId = selectedTitle?.tmdbId;
  const selectedKind = selectedTitle?.kind;
  useEffect(() => {
    if (!selectedId || selectedKind !== 'series' || !selectedTmdbId) return;
    const controller = new AbortController();
    getTMDBSeasons(selectedTmdbId, controller.signal)
      .then((result) => {
        setSeasonResult({ titleId: selectedId, seasons: result, error: '' });
        setSelectedSeason((current) => result.some((season) => season.season_number === current) ? current : result[0]?.season_number ?? 1);
      })
      .catch((error: unknown) => { if (!controller.signal.aborted) setSeasonResult({ titleId: selectedId, seasons: [], error: error instanceof TMDBError ? error.message : 'Could not load episode information.' }); });
    return () => controller.abort();
  }, [selectedId, selectedTmdbId, selectedKind]);

  const openTitle = (title: CatalogTitle) => {
    setSelectedTitle(title);
    setSelectedSeason(getTracking(title.id)?.currentSeason ?? 1);
  };

  const saveTitleSettings = (status: WatchStatus, selectedCategories: string[], favorite: boolean) => {
    if (selectedTitle) saveTracking(selectedTitle, status, selectedCategories, favorite);
    setShowSettings(false);
  };

  const onPressWatchedAction = () => {
    if (!selectedTitle) return;
    if (tracking?.status === 'watched') {
      setConfirmUnwatched(true);
    } else if (selectedTitle.kind === 'movie' || allSeriesEpisodesWatched) {
      markTitleWatched(selectedTitle.id);
    } else if (targetSeason && targetEpisode) {
      setSelectedSeason(targetSeason.season_number);
      selectSeason(selectedTitle.id, targetSeason.season_number);
      toggleEpisode(selectedTitle.id, targetSeason.season_number, targetEpisode);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeading>WatchLog</ScreenHeading>
        <Text style={styles.subtitle}>Your watchlist</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Pill label="Default" selected={filter === 'favorites'} onPress={() => setFilter('favorites')} compact />
          {categories.map((category) => <Pill key={category.id} label={category.name} selected={filter === category.id} onPress={() => setFilter(category.id)} compact />)}
          <Pressable accessibilityRole="button" accessibilityLabel="Create category" onPress={() => setShowCategoryDialog(true)} style={({ pressed }) => [styles.addCategoryChip, pressed && styles.pressed]}><Text style={styles.addCategoryText}>+</Text></Pressable>
        </ScrollView>

        {titles.length ? (
          <View style={styles.grid}>
            {titles.map(({ title, tracking: item }) => (
              <Pressable key={title.id} accessibilityRole="button" accessibilityLabel={`Open ${title.name}`} onPress={() => openTitle(title)} style={({ pressed }) => [styles.posterItem, pressed && styles.pressed]}>
                <PosterPlaceholder width="100%" height={218} radius={9} posterUrl={title.posterUrl} />
                <Text numberOfLines={1} style={styles.posterTitle}>{title.name}</Text>
                <Text numberOfLines={1} style={styles.posterMeta}>{title.kind === 'series' ? `S${item.currentSeason} · ${item.watchedEpisodes} watched` : title.year || 'Movie'} · {item.status === 'want' ? 'Want to watch' : item.status === 'watching' ? 'Watching' : 'Watched'}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.empty}><Text style={styles.emptyTitle}>Nothing here yet</Text><Text style={styles.emptyText}>Add movies and series from Search, then they’ll appear in your categories.</Text></View>
        )}
      </ScrollView>

      <Modal visible={Boolean(selectedTitle)} animationType="slide" onRequestClose={() => setSelectedTitle(null)}>
        {selectedTitle ? <SafeAreaView style={styles.detailSafe} edges={['top', 'left', 'right']}>
          <View style={styles.detailHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => setSelectedTitle(null)} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable>
            <Text numberOfLines={1} style={styles.detailHeaderTitle}>{selectedTitle.name}</Text>
            <Pressable accessibilityRole="button" onPress={() => setShowSettings(true)} style={styles.editButton}><Text style={styles.editText}>Edit</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.detailContent} showsVerticalScrollIndicator={false}>
            <View style={styles.detailTitleRow}>
              <PosterPlaceholder width={78} height={116} posterUrl={selectedTitle.posterUrl} />
              <View style={styles.detailMeta}><Text style={styles.detailName}>{selectedTitle.name}</Text><Text style={styles.detailSub}>{selectedTitle.year || 'Year unknown'} · {selectedTitle.kind === 'series' ? 'Series' : 'Movie'}</Text>
                {selectedTitle.kind === 'series' ? <Text style={styles.progressText}>{tracking?.watchedEpisodes ?? 0} episodes watched</Text> : null}
                <View style={styles.detailPills}><Pressable onPress={() => setShowSettings(true)} style={styles.detailPill}><Text style={styles.detailPillText}>{tracking?.status === 'watched' ? 'Watched' : tracking?.status === 'watching' ? 'Watching' : 'Want to watch'} · Edit</Text></Pressable><Pressable onPress={() => setShowSettings(true)} style={styles.detailPill}><Text numberOfLines={1} style={styles.detailPillText}>{tracking?.categories.map((id) => categories.find((c) => c.id === id)?.name).filter(Boolean).join(', ') || (tracking?.favorite ? 'Favorites' : 'Default')} · Edit</Text></Pressable></View>
              </View>
            </View>
            <TitleAbout title={selectedTitle} compact />

            {selectedTitle.kind === 'series' ? <>
              <View style={styles.seasonHeading}><View style={styles.seasonTitleRow}><Text style={styles.sectionHeading}>Episodes</Text>{seasons.length ? <Text style={styles.episodeSummary}>{seasons.length} seasons · {totalEpisodes} episodes</Text> : null}</View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.seasonChips}>{seasons.map((season) => <Pressable key={season.season_number} onPress={() => { setSelectedSeason(season.season_number); selectSeason(selectedTitle.id, season.season_number); }} style={[styles.seasonChip, selectedSeason === season.season_number && styles.seasonChipSelected]}><Text style={[styles.seasonChipText, selectedSeason === season.season_number && styles.seasonChipTextSelected]}>Season {season.season_number} · {season.episode_count} eps</Text></Pressable>)}</ScrollView></View>
              {loadingSeasons ? <ActivityIndicator color={palette.blue} style={styles.loading} /> : seasonError ? <Text style={styles.seasonError}>{seasonError}</Text> : activeSeason ? <View style={styles.episodeGrid}>{Array.from({ length: activeSeason.episode_count }, (_, i) => i + 1).map((episode) => {
                const watched = watchedThisSeason.includes(episode);
                return <Pressable key={episode} accessibilityRole="button" accessibilityState={{ selected: watched }} onPress={() => onPressEpisode(episode)} style={({ pressed }) => [styles.episodeCell, watched && styles.episodeWatched, pressed && styles.pressed]}><Text style={[styles.episodeText, watched && styles.episodeTextWatched]}>E{episode}</Text></Pressable>;
              })}</View> : <Text style={styles.seasonError}>Episode details are unavailable for this series.</Text>}
            </> : null}
          </ScrollView>
          {(selectedTitle.kind === 'movie' || tracking?.status === 'watched' || targetEpisode !== undefined || allSeriesEpisodesWatched) ? <View style={[styles.detailFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Pressable accessibilityRole="button" onPress={onPressWatchedAction} style={({ pressed }) => [allSeriesEpisodesWatched || selectedTitle.kind === 'movie' || tracking?.status === 'watched' ? styles.completeButton : styles.nextEpisodeButton, styles.footerAction, tracking?.status === 'watched' && styles.alreadyCompleteButton, pressed && styles.pressed]}>
              <Text style={styles.completeText}>{tracking?.status === 'watched'
                ? `${selectedTitle.kind === 'movie' ? 'Movie' : 'Series'} watched ✓ · Undo?`
                : selectedTitle.kind === 'movie' ? 'Mark movie as watched'
                  : allSeriesEpisodesWatched ? 'Mark series as watched'
                    : targetSeason && targetEpisode ? `+1  Watch S${targetSeason.season_number} E${targetEpisode}` : 'Mark episode as watched'}</Text>
            </Pressable>
          </View> : null}
        </SafeAreaView> : null}
      </Modal>
      <AddTitleSheet visible={showSettings} title={selectedTitle} tracking={tracking} categories={categories} onClose={() => setShowSettings(false)} onSave={saveTitleSettings} onCreateCategory={createCategory} />
      <CategoryNameDialog visible={showCategoryDialog} onClose={() => setShowCategoryDialog(false)} onCreate={(name) => Boolean(createCategory(name))} />
      <Modal transparent visible={Boolean(pendingEpisode)} animationType="fade" onRequestClose={() => setPendingEpisode(null)}>
        <View style={styles.confirmRoot}>
          <Pressable style={styles.confirmScrim} onPress={() => setPendingEpisode(null)} accessibilityLabel="Close episode confirmation" />
          <View style={styles.confirmDialog}>
            <Text style={styles.confirmTitle}>You skipped earlier episodes</Text>
            <Text style={styles.confirmBody}>{pendingEpisode ? `Mark episodes before E${pendingEpisode.episode} as watched too?` : ''}</Text>
            <Pressable onPress={() => { if (pendingEpisode) toggleEpisode(pendingEpisode.titleId, pendingEpisode.season, pendingEpisode.episode, true); setPendingEpisode(null); }} style={styles.confirmPrimary}><Text style={styles.confirmPrimaryText}>Yes, mark earlier episodes</Text></Pressable>
            <Pressable onPress={() => { if (pendingEpisode) toggleEpisode(pendingEpisode.titleId, pendingEpisode.season, pendingEpisode.episode); setPendingEpisode(null); }} style={styles.confirmSecondary}><Text style={styles.confirmSecondaryText}>No, only this episode</Text></Pressable>
          </View>
        </View>
      </Modal>
      <Modal transparent visible={confirmUnwatched} animationType="fade" onRequestClose={() => setConfirmUnwatched(false)}>
        <View style={styles.confirmRoot}>
          <Pressable style={styles.confirmScrim} onPress={() => setConfirmUnwatched(false)} accessibilityLabel="Close watched confirmation" />
          <View style={styles.confirmDialog}>
            <Text style={styles.confirmTitle}>Mark as not watched?</Text>
            <Text style={styles.confirmBody}>This will remove the watched status from {selectedTitle?.name}.</Text>
            <Pressable onPress={() => { if (selectedTitle) unmarkTitleWatched(selectedTitle.id); setConfirmUnwatched(false); }} style={styles.confirmPrimary}><Text style={styles.confirmPrimaryText}>Yes, mark as not watched</Text></Pressable>
            <Pressable onPress={() => setConfirmUnwatched(false)} style={styles.confirmSecondary}><Text style={styles.confirmSecondaryText}>No, keep it watched</Text></Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(palette: ReturnType<typeof usePalette>) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.white },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28, maxWidth: 470, width: '100%', alignSelf: 'center' },
  subtitle: { color: palette.muted, fontSize: 14, marginTop: 4 },
  filters: { gap: 8, paddingVertical: 18 },
  addCategoryChip: { width: 32, height: 32, borderRadius: 16, backgroundColor: palette.line, alignItems: 'center', justifyContent: 'center' },
  addCategoryText: { color: palette.ink, fontSize: 20, lineHeight: 23 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18 },
  posterItem: { width: '48%', minWidth: 0 },
  posterTitle: { color: palette.ink, fontSize: 14, fontWeight: '600', marginTop: 7 },
  posterMeta: { color: palette.muted, fontSize: 11, marginTop: 3 },
  empty: { backgroundColor: palette.soft, borderRadius: 14, padding: 20, marginTop: 12 },
  emptyTitle: { color: palette.ink, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptyText: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  detailSafe: { flex: 1, backgroundColor: palette.white },
  detailHeader: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 },
  backButton: { width: 30, height: 40, justifyContent: 'center' },
  backText: { color: palette.ink, fontSize: 32, lineHeight: 36 },
  detailHeaderTitle: { flex: 1, color: palette.ink, fontSize: 16, fontWeight: '700' },
  editButton: { paddingHorizontal: 10, paddingVertical: 8 },
  editText: { color: palette.blue, fontSize: 13, fontWeight: '600' },
  detailContent: { paddingHorizontal: 20, paddingTop: 8 },
  detailFooter: { paddingHorizontal: 20, paddingTop: 10, backgroundColor: palette.white, borderTopWidth: 1, borderTopColor: palette.line },
  detailTitleRow: { flexDirection: 'row', gap: 13, marginBottom: 18 },
  detailMeta: { flex: 1, justifyContent: 'center', minWidth: 0 },
  detailName: { color: palette.ink, fontSize: 19, fontWeight: '700' },
  detailSub: { color: palette.muted, fontSize: 12, marginTop: 4 },
  progressText: { color: palette.blue, fontSize: 12, marginTop: 5 },
  detailPills: { gap: 5, marginTop: 7, alignItems: 'flex-start' },
  detailPill: { backgroundColor: palette.soft, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5, maxWidth: '100%' },
  detailPillText: { color: palette.ink, fontSize: 10, fontWeight: '500' },
  sectionHeading: { color: palette.ink, fontSize: 16, fontWeight: '700' },
  seasonHeading: { marginTop: 2, marginBottom: 12 },
  seasonTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  episodeSummary: { color: palette.muted, fontSize: 11 },
  seasonChips: { gap: 7, paddingTop: 9 },
  seasonChip: { backgroundColor: palette.soft, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 6 },
  seasonChipSelected: { backgroundColor: palette.ink },
  seasonChipText: { color: palette.ink, fontSize: 11, fontWeight: '600' },
  seasonChipTextSelected: { color: palette.white },
  loading: { marginVertical: 22 },
  seasonError: { color: palette.muted, fontSize: 12, paddingVertical: 14 },
  episodeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  episodeCell: { width: '23%', minHeight: 39, borderRadius: 8, backgroundColor: palette.line, alignItems: 'center', justifyContent: 'center' },
  episodeWatched: { backgroundColor: '#22a65b' },
  episodeText: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  episodeTextWatched: { color: palette.white },
  nextEpisodeButton: { height: 48, borderRadius: 11, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  nextEpisodeText: { color: palette.white, fontWeight: '700', fontSize: 14 },
  completeButton: { height: 48, borderRadius: 11, backgroundColor: '#22a65b', alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  footerAction: { marginTop: 0 },
  alreadyCompleteButton: { backgroundColor: '#178447' },
  completeText: { color: palette.white, fontWeight: '700', fontSize: 14 },
  confirmRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  confirmScrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,24,28,0.48)' },
  confirmDialog: { width: '100%', maxWidth: 360, backgroundColor: palette.white, borderRadius: 18, padding: 20, gap: 12 },
  confirmTitle: { color: palette.ink, fontSize: 18, fontWeight: '700' },
  confirmBody: { color: palette.muted, fontSize: 14, lineHeight: 20, marginBottom: 4 },
  confirmPrimary: { minHeight: 44, borderRadius: 10, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  confirmPrimaryText: { color: palette.white, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  confirmSecondary: { minHeight: 44, borderRadius: 10, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  confirmSecondaryText: { color: palette.ink, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.76 },
});
}