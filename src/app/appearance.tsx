import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme, type ThemePreference } from '@/providers/theme-provider';

const choices: { id: ThemePreference; title: string; description: string }[] = [
  { id: 'system', title: 'System', description: 'Follow your device appearance' },
  { id: 'light', title: 'Light', description: 'Use a light background' },
  { id: 'dark', title: 'Dark', description: 'Use a black background' },
];

export default function AppearanceScreen() {
  const { palette, preference, setPreference } = useTheme();
  const styles = makeStyles(palette);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" onPress={() => router.back()} style={styles.backButton}><Text style={styles.backIcon}>‹</Text></Pressable>
        <Text style={styles.title}>Appearance</Text>
      </View>
      <View style={styles.content}>
        {choices.map((choice) => {
          const selected = preference === choice.id;
          return (
            <Pressable key={choice.id} accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => setPreference(choice.id)} style={({ pressed }) => [styles.choice, selected && styles.choiceSelected, pressed && styles.pressed]}>
              <View style={styles.choiceCopy}>
                <Text style={styles.choiceTitle}>{choice.title}</Text>
                <Text style={styles.choiceDescription}>{choice.description}</Text>
              </View>
              <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>{selected ? <View style={styles.radioInner} /> : null}</View>
            </Pressable>
          );
        })}
      </View>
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
    content: { width: '100%', maxWidth: 470, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20, gap: 10 },
    choice: { minHeight: 76, borderRadius: 14, backgroundColor: palette.soft, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
    choiceSelected: { borderWidth: 1, borderColor: palette.blue },
    choiceCopy: { flex: 1 },
    choiceTitle: { color: palette.ink, fontSize: 15, fontWeight: '600' },
    choiceDescription: { color: palette.muted, fontSize: 12, marginTop: 4 },
    radioOuter: { width: 22, height: 22, borderWidth: 2, borderColor: palette.line, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    radioOuterSelected: { borderColor: palette.blue },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.blue },
    pressed: { opacity: 0.76 },
  });
}
