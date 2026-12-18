import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePalette } from '@/providers/theme-provider';


export default function StorageScreen() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Storage</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.statusCard}>
          <View style={styles.statusIcon}><Text style={styles.check}>✓</Text></View>
          <View style={styles.copy}>
            <Text style={styles.cardTitle}>Saved on this device</Text>
            <Text style={styles.description}>WatchLog automatically saves your profile, watchlist, categories, and episode progress. They’ll still be here when you reopen the app.</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

function makeStyles(palette: ReturnType<typeof usePalette>) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.white },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 20, gap: 12 },
  backButton: { width: 36, height: 40, justifyContent: 'center' },
  backIcon: { color: palette.ink, fontSize: 32, lineHeight: 36 },
  title: { color: palette.ink, fontSize: 24, fontWeight: '700' },
  content: { width: '100%', maxWidth: 470, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20 },
  statusCard: { minHeight: 114, flexDirection: 'row', alignItems: 'flex-start', gap: 14, backgroundColor: palette.soft, borderRadius: 14, padding: 16 },
  statusIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  check: { color: palette.blue, fontSize: 20, fontWeight: '700' },
  copy: { flex: 1 },
  cardTitle: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  description: { color: palette.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  pressed: { opacity: 0.75 },
});
}
