import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddTitleSheet, Pill, ScreenHeading, TitleRow } from '@/components/movie-ui';
import { useWatchlist } from '@/providers/watchlist-provider';
import { usePalette } from '@/providers/theme-provider';
import { getPopularTMDB, searchTMDB, TMDBError, type TMDBFilter } from '@/services/tmdb';
import type { CatalogTitle } from '@/types/watchlist';

export default function SearchScreen() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  const { categories, getTracking, saveTracking, createCategory } = useWatchlist();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TMDBFilter>('all');
  const [results, setResults] = useState<CatalogTitle[]>([]);
  const [selectedTitle, setSelectedTitle] = useState<CatalogTitle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const normalizedQuery = query.trim();

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      const request = normalizedQuery.length < 2
        ? getPopularTMDB(filter, controller.signal)
        : searchTMDB(normalizedQuery, filter, controller.signal);
      request
        .then((titles) => {
          if (!controller.signal.aborted) setResults(titles);
        })
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return;
          setResults([]);
          setError(cause instanceof TMDBError ? cause.message : 'Could not connect to TMDB. Check your connection and try again.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, normalizedQuery.length < 2 ? 0 : 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filter, normalizedQuery]);

  const updateQuery = (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      setError(null);
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <ScreenHeading>Search</ScreenHeading>
        <TextInput
          value={query}
          onChangeText={updateQuery}
          placeholder="Movies and series"
          placeholderTextColor={palette.muted}
          returnKeyType="search"
          style={styles.searchInput}
          accessibilityLabel="Search TMDB movies and series"
        />
        <View style={styles.filters}>
          <Pill label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Pill label="Movies" selected={filter === 'movie'} onPress={() => setFilter('movie')} />
          <Pill label="Series" selected={filter === 'series'} onPress={() => setFilter('series')} />
        </View>

        <Text style={styles.sectionTitle}>{normalizedQuery.length < 2 ? filter === 'series' ? 'Popular series' : 'Popular movies' : 'Results'}</Text>
        {loading ? (
          <View style={styles.messageRow}><ActivityIndicator color={palette.blue} /><Text style={styles.message}>{normalizedQuery.length < 2 ? 'Loading popular picks…' : 'Searching TMDB…'}</Text></View>
        ) : null}
        {error ? <Text accessibilityRole="alert" style={styles.errorMessage}>{error}</Text> : null}
        {!error && !loading && results.length === 0 ? <Text style={styles.message}>{normalizedQuery.length < 2 ? 'No popular titles to show right now.' : 'No titles found. Try another search.'}</Text> : null}

        <View style={styles.results}>
          {results.map((title) => (
            <TitleRow
              key={title.id}
              title={title}
              tracking={getTracking(title.id)}
              onPress={() => setSelectedTitle(title)}
            />
          ))}
        </View>
        <Text style={styles.attribution}>This product uses the TMDB API but is not endorsed or certified by TMDB.</Text>
      </ScrollView>
      <AddTitleSheet
        key={selectedTitle?.id ?? 'closed'}
        visible={selectedTitle !== null}
        title={selectedTitle}
        tracking={selectedTitle ? getTracking(selectedTitle.id) : undefined}
        categories={categories}
        onClose={() => setSelectedTitle(null)}
        onSave={(status, selectedCategories, favorite) => {
          if (selectedTitle) saveTracking(selectedTitle, status, selectedCategories, favorite);
          setSelectedTitle(null);
        }}
        onCreateCategory={createCategory}
      />
    </SafeAreaView>
  );
}

function makeStyles(palette: ReturnType<typeof usePalette>) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.white },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20, maxWidth: 470, width: '100%', alignSelf: 'center' },
  searchInput: { height: 44, borderRadius: 10, backgroundColor: palette.line, paddingHorizontal: 16, color: palette.ink, fontSize: 14, marginTop: 16 },
  filters: { flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 16 },
  sectionTitle: { color: palette.ink, fontSize: 16, fontWeight: '600', marginBottom: 10 },
  results: { gap: 12 },
  messageRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  message: { color: palette.muted, fontSize: 14, marginVertical: 14 },
  errorMessage: { color: palette.ink, backgroundColor: palette.soft, borderRadius: 12, padding: 14, fontSize: 13, lineHeight: 19, marginVertical: 4 },
  attribution: { color: palette.muted, fontSize: 10, lineHeight: 15, marginTop: 24, marginBottom: 12, textAlign: 'center' },
});
}