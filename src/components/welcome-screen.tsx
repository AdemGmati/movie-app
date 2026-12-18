import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getPopularTMDB } from '@/services/tmdb';
import type { CatalogTitle } from '@/types/watchlist';
import { usePalette } from '@/providers/theme-provider';

export default function WelcomeScreen({ onGetStarted }: { onGetStarted: () => void }) {
  const palette = usePalette();
  const styles = makeStyles(palette);
  const [movies, setMovies] = useState<CatalogTitle[]>([]);
  const { height } = useWindowDimensions();

  useEffect(() => {
    const controller = new AbortController();
    getPopularTMDB('movie', controller.signal)
      .then((titles) => setMovies(titles.slice(0, 3)))
      .catch(() => setMovies([]));
    return () => controller.abort();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={[styles.content, height < 700 && styles.compactContent]}>
        <Text style={styles.stepLabel}>Welcome</Text>
        <Image source={require('../../assets/images/watchlog-logo.webp')} contentFit="contain" style={styles.logo} accessibilityLabel="WatchLog logo" />

        <View style={styles.artwork} accessibilityLabel="Popular movies from TMDB">
          {Array.from({ length: 3 }, (_, index) => {
            const movie = movies[index];
            const posterStyle = [styles.poster0, styles.poster1, styles.poster2][index];
            return (
              <View key={movie?.id ?? `poster-${index}`} style={[styles.posterCard, posterStyle]}>
                {movie?.posterUrl ? <Image source={movie.posterUrl} contentFit="cover" style={styles.posterImage} transition={250} /> : null}
              </View>
            );
          })}
        </View>

        <View style={styles.pagination} accessibilityLabel="Welcome, step 1 of 4">
          {[0, 1, 2, 3, 4, 5].map((step) => <View key={step} style={[styles.pageMark, step < 4 ? styles.activePageMark : styles.inactivePageMark]} />)}
        </View>

        <View style={styles.intro}>
          <Text style={styles.title}>WatchLog</Text>
          <Text style={styles.description}>Track every movie and series you watch, in one place</Text>
        </View>

        <Pressable accessibilityRole="button" onPress={onGetStarted} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
          <Text style={styles.buttonText}>Get started</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function makeStyles(palette: ReturnType<typeof usePalette>) {
return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.white },
  content: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 14, paddingBottom: 20 },
  compactContent: { paddingTop: 5, paddingBottom: 10 },
  stepLabel: { color: palette.muted, fontSize: 14, fontWeight: '500' },
  logo: { width: 48, height: 48, alignSelf: 'center', marginTop: 20 },
  artwork: { height: 220, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  posterCard: { position: 'absolute', width: 106, height: 156, borderRadius: 10, backgroundColor: palette.poster, overflow: 'hidden' },
  poster0: { transform: [{ rotate: '-8deg' }], marginLeft: -112, marginTop: 12, zIndex: 1 },
  poster1: { transform: [{ rotate: '8deg' }], marginLeft: 112, marginTop: -4, zIndex: 1 },
  poster2: { width: 118, height: 184, zIndex: 2 },
  posterImage: { width: '100%', height: '100%' },
  pagination: { flexDirection: 'row', alignSelf: 'center', gap: 4, marginTop: 2 },
  pageMark: { height: 4, borderRadius: 3 },
  activePageMark: { width: 13, backgroundColor: palette.blue },
  inactivePageMark: { width: 13, backgroundColor: palette.line },
  intro: { alignItems: 'center', marginTop: 27 },
  title: { color: palette.ink, fontSize: 26, fontWeight: '700', letterSpacing: -0.4 },
  description: { maxWidth: 250, color: palette.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  button: { minHeight: 52, borderRadius: 12, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', marginTop: 'auto', marginBottom: 22 },
  buttonPressed: { opacity: 0.85 },
  buttonText: { color: palette.white, fontSize: 14, fontWeight: '700' },
});
}
