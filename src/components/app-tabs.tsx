import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '@/providers/theme-provider';

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children' | 'href'> & { glyph?: string; symbol?: 'person'; label: string };

function TabButton({ isFocused, glyph, symbol, label, ...pressableProps }: TabButtonProps) {
  const palette = usePalette();
  const styles = makeStyles(palette);
  return (
    <Pressable {...pressableProps} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} style={styles.tabButton}>
      {symbol === 'person' ? (
        <SymbolView
          name={{ ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }}
          size={25}
          tintColor={isFocused ? palette.blue : palette.muted}
          style={styles.symbol}
        />
      ) : <Text style={[styles.tabGlyph, isFocused && styles.focused]}>{glyph}</Text>}
      <Text style={[styles.tabLabel, isFocused && styles.focused]}>{label}</Text>
    </Pressable>
  );
}

export default function AppTabs() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  const insets = useSafeAreaInsets();
  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.slot} />
      <TabList style={[styles.tabList, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TabTrigger name="home" href="/(tabs)" asChild>
          <TabButton glyph="⌂" label="Home" />
        </TabTrigger>
        <TabTrigger name="search" href="/(tabs)/search" asChild>
          <TabButton glyph="⌕" label="Search" />
        </TabTrigger>
        <TabTrigger name="profile" href="/(tabs)/profile" asChild>
          <TabButton symbol="person" label="Profile" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function makeStyles(palette: ReturnType<typeof usePalette>) {
return StyleSheet.create({
  tabs: { flex: 1, backgroundColor: palette.white },
  slot: { flex: 1 },
  tabList: { flexDirection: 'row', minHeight: 80, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.line, backgroundColor: palette.white, alignItems: 'flex-start', paddingTop: 10 },
  tabButton: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', minHeight: 56, gap: 2 },
  tabGlyph: { height: 26, lineHeight: 25, color: palette.muted, fontSize: 24, fontWeight: '500', textAlign: 'center' },
  tabLabel: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  symbol: { width: 26, height: 26 },
  focused: { color: palette.blue },
});
}
