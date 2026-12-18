import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePalette } from '@/providers/theme-provider';

export default function AppLoadingScreen() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.page}>

        <View style={styles.center}>
          <Image
            source={require('../../assets/images/watchlog-logo.webp')}
            contentFit="contain"
            style={styles.logo}
            accessibilityLabel="WatchLog logo"
          />
          <Text style={styles.brand}>WatchLog</Text>
          <View style={styles.progressTrack} accessibilityLabel="Loading your watchlist">
            <View style={styles.progress} />
          </View>
        </View>

        <Text style={styles.message}>Loading your watchlist...</Text>
      </View>
    </SafeAreaView>
  );
}

function makeStyles(palette: ReturnType<typeof usePalette>) {
return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.white },
  page: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 18, paddingBottom: 30 },
  stepLabel: { color: palette.muted, fontSize: 14, fontWeight: '500' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 22 },
  logo: { width: 70, height: 70 },
  brand: { color: palette.ink, fontSize: 18, fontWeight: '700', marginTop: 14 },
  progressTrack: { width: 80, height: 3, borderRadius: 2, backgroundColor: palette.line, overflow: 'hidden', marginTop: 13 },
  progress: { width: '50%', height: '100%', backgroundColor: palette.blue },
  message: { alignSelf: 'center', color: palette.muted, fontSize: 10, textAlign: 'center' },
});
}
