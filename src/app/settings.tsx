import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/providers/theme-provider';

type SettingsRoute = '/account' | '/notifications' | '/storage' | '/appearance';
type SettingsRow = { icon: string; label: string; detail: string; route?: SettingsRoute };
const sections: { title: string; rows: SettingsRow[] }[] = [
  { title: 'Account', rows: [{ icon: '♙', label: 'Account', detail: 'Profile name and photo', route: '/account' }] },
  { title: 'Preferences', rows: [
    { icon: '文', label: 'Language', detail: 'App language' },
    { icon: '◐', label: 'Appearance', detail: 'Theme and display' },
    { icon: '♧', label: 'Notifications', detail: 'Turn notifications on or off', route: '/notifications' },
  ] },
  { title: 'App', rows: [
    { icon: '▣', label: 'Storage', detail: 'On this device', route: '/storage' },
    { icon: '⌑', label: 'Privacy & security', detail: 'Privacy preferences' },
  ] },
  { title: 'Support', rows: [
    { icon: '?', label: 'Help & support', detail: 'Get help with WatchLog' },
    { icon: 'ⓘ', label: 'About WatchLog', detail: 'App information' },
  ] },
];

export default function SettingsScreen() {
  const { palette, preference } = useTheme();
  const styles = makeStyles(palette);
  const appearanceLabel = preference === 'system' ? 'System' : preference === 'dark' ? 'Dark' : 'Light';
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to profile" onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionCard}>
              {section.rows.map((row, index) => {
                const route = row.route ?? (row.label === 'Appearance' ? '/appearance' as const : undefined);
                const rowContent = (
                  <>
                    <View style={styles.rowIconWrap}><Text style={styles.rowIcon}>{row.icon}</Text></View>
                    <View style={styles.rowText}>
                      <Text style={styles.rowLabel}>{row.label}</Text>
                      <Text style={styles.rowDetail}>{row.label === 'Appearance' ? appearanceLabel : row.detail}</Text>
                    </View>
                    <Text style={styles.rowChevron}>›</Text>
                  </>
                );
                const rowStyle = [styles.row, index > 0 && styles.rowDivider];
                return route ? (
                  <Pressable key={row.label} accessibilityRole="button" onPress={() => router.push(route)} style={({ pressed }) => [...rowStyle, pressed && styles.pressed]}>
                    {rowContent}
                  </Pressable>
                ) : <View key={row.label} style={rowStyle}>{rowContent}</View>;
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(palette: ReturnType<typeof useTheme>['palette']) {
return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.white },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingHorizontal: 20, gap: 12 },
  backButton: { width: 36, height: 40, justifyContent: 'center' },
  backIcon: { color: palette.ink, fontSize: 32, lineHeight: 36 },
  title: { color: palette.ink, fontSize: 24, fontWeight: '700' },
  content: { width: '100%', maxWidth: 470, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30 },
  section: { marginBottom: 22 },
  sectionTitle: { color: palette.muted, fontSize: 13, fontWeight: '600', marginBottom: 9, marginLeft: 4 },
  sectionCard: { backgroundColor: palette.soft, borderRadius: 15, paddingHorizontal: 14 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line },
  rowIconWrap: { width: 36, height: 36, borderRadius: 11, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  rowIcon: { color: palette.ink, fontSize: 18, fontWeight: '600' },
  rowText: { flex: 1 },
  rowLabel: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  rowDetail: { color: palette.muted, fontSize: 12, marginTop: 3 },
  rowChevron: { color: palette.muted, fontSize: 25, marginHorizontal: 3 },
  pressed: { opacity: 0.72 },
});
}
