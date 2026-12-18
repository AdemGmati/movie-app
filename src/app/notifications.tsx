import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePalette } from '@/providers/theme-provider';
import { loadNotificationsEnabled, saveNotificationsEnabled } from '@/services/app-preferences';

export default function NotificationsScreen() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotificationsEnabled().then(setEnabled).finally(() => setLoading(false));
  }, []);

  const toggleNotifications = (value: boolean) => {
    setEnabled(value);
    void saveNotificationsEnabled(value);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Notifications</Text>
      </View>
      {loading ? <ActivityIndicator color={palette.blue} style={styles.loading} /> : (
        <View style={styles.content}>
          <View style={styles.preferenceRow}>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>Allow notifications</Text>
              <Text style={styles.description}>Turn WatchLog notifications on or off.</Text>
            </View>
            <Switch
              accessibilityLabel="Allow notifications"
              value={enabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: palette.line, true: palette.blue }}
              thumbColor={palette.white}
            />
          </View>
        </View>
      )}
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
  loading: { marginTop: 60 },
  preferenceRow: { minHeight: 80, borderRadius: 14, backgroundColor: palette.soft, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 16 },
  copy: { flex: 1 },
  rowTitle: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  description: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  pressed: { opacity: 0.75 },
});
}
