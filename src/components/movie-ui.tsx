import { useMemo, useState } from 'react';
import { Image } from 'expo-image';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type DimensionValue,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LightPalette } from '@/constants/palette';
import { usePalette } from '@/providers/theme-provider';
import type { CatalogTitle, TrackedTitle, WatchCategory, WatchStatus } from '@/types/watchlist';

export const Palette = LightPalette;

export function PosterPlaceholder({
  width = 64,
  height = 96,
  radius = 8,
  posterUrl,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  posterUrl?: string;
}) {
  const palette = usePalette();
  return (
    <View style={{ width, height, borderRadius: radius, backgroundColor: palette.poster, flexShrink: 0, overflow: 'hidden' }}>
      {posterUrl ? <Image source={posterUrl} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
    </View>
  );
}

export function ScreenHeading({ children }: { children: string }) {
  const { styles } = useMovieStyles();
  return <Text style={styles.screenHeading}>{children}</Text>;
}

export function SectionHeading({ children, style }: { children: string; style?: object }) {
  const { styles } = useMovieStyles();
  return <Text style={[styles.sectionHeading, style]}>{children}</Text>;
}

export function Pill({
  label,
  selected,
  onPress,
  compact = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  compact?: boolean;
}) {
  const { styles } = useMovieStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.pill, selected && styles.pillSelected, compact && styles.pillCompact, pressed && styles.pressed]}>
      <Text style={[styles.pillText, selected && styles.pillTextSelected, compact && styles.pillTextCompact]}>{label}</Text>
    </Pressable>
  );
}

export function TitleRow({
  title,
  tracking,
  onPress,
  onRemove,
}: {
  title: CatalogTitle;
  tracking?: TrackedTitle;
  onPress?: () => void;
  onRemove?: () => void;
}) {
  const { styles } = useMovieStyles();
  const content = (
    <>
      <PosterPlaceholder width={64} height={96} posterUrl={title.posterUrl} />
      <View style={styles.titleMeta}>
        <Text numberOfLines={1} style={styles.titleRowTitle}>{title.name}</Text>
        <Text style={styles.titleRowSub}>{title.year || 'Year unknown'} · {title.kind === 'series' ? 'Series' : 'Movie'}{title.rating ? ` · ★ ${title.rating.toFixed(1)}` : ''}</Text>
        {tracking?.status === 'watching' && title.kind === 'series' ? (
          <Text style={styles.titleRowProgress}>S{tracking.currentSeason} · {tracking.watchedEpisodes} watched</Text>
        ) : null}
      </View>
      {onPress ? (
        <View style={[styles.addButton, tracking && styles.addedButton]}>
          <Text style={[styles.addButtonText, tracking && styles.addedButtonText]}>{tracking ? 'Added' : 'Add'}</Text>
        </View>
      ) : null}
      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${title.name} from your watchlist`}
          onPress={onRemove}
          style={({ pressed }) => [styles.removeFromCategoryButton, pressed && styles.pressed]}>
          <Text style={styles.removeFromCategoryText}>Remove</Text>
        </Pressable>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title.name}, ${tracking ? 'already added' : 'add to watchlist'}`}
        onPress={onPress}
        style={({ pressed }) => [styles.titleRow, pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }

  return (
    <View style={styles.titleRow}>
      {content}
    </View>
  );
}

export function TitleAbout({ title, compact = false }: { title: CatalogTitle; compact?: boolean }) {
  const { styles } = useMovieStyles();
  const [expanded, setExpanded] = useState(false);
  return title.source === 'tmdb' ? (
    <View style={styles.movieDetails}>
      <Text style={styles.movieDetailsHeading}>About this {title.kind === 'series' ? 'series' : 'movie'}</Text>
      {!compact ? <View style={styles.movieFacts}>
        <View style={styles.movieFact}><Text style={styles.movieFactValue}>{title.year || '—'}</Text><Text style={styles.movieFactLabel}>Release</Text></View>
        <View style={styles.movieFact}><Text style={styles.movieFactValue}>{title.rating ? `★ ${title.rating.toFixed(1)}` : '—'}</Text><Text style={styles.movieFactLabel}>TMDB rating</Text></View>
        <View style={styles.movieFact}><Text style={styles.movieFactValue}>{title.kind === 'series' ? 'Series' : 'Movie'}</Text><Text style={styles.movieFactLabel}>Type</Text></View>
      </View> : null}
      <Text numberOfLines={compact && !expanded ? 2 : 4} style={[styles.movieOverview, compact && styles.compactOverview]}>{title.overview || 'No overview is available for this title.'}</Text>
      {compact && title.overview && title.overview.length > 100 ? <Pressable accessibilityRole="button" onPress={() => setExpanded((value) => !value)}><Text style={styles.moreText}>{expanded ? 'less' : 'more'}</Text></Pressable> : null}
    </View>
  ) : null;
}

const statusOptions: { key: WatchStatus; label: string }[] = [
  { key: 'want', label: 'Want to watch' },
  { key: 'watching', label: 'Watching' },
  { key: 'watched', label: 'Watched' },
];

export function AddTitleSheet({
  visible,
  title,
  tracking,
  categories,
  onClose,
  onSave,
  onCreateCategory,
}: {
  visible: boolean;
  title: CatalogTitle | null;
  tracking?: TrackedTitle;
  categories: WatchCategory[];
  onClose: () => void;
  onSave: (status: WatchStatus, categories: string[], favorite: boolean) => void;
  onCreateCategory: (name: string) => WatchCategory | null;
}) {
  const { palette, styles } = useMovieStyles();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [status, setStatus] = useState<WatchStatus>(tracking?.status ?? 'want');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => tracking?.categories ?? []);
  const [favorite, setFavorite] = useState(tracking?.favorite ?? false);
  const [favoriteTouched, setFavoriteTouched] = useState(Boolean(tracking));
  const [showCategoryInput, setShowCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const favoriteValue = favoriteTouched ? favorite : selectedCategories.length === 0;

  if (!title) return null;

  const toggleCategory = (id: string) => {
    setSelectedCategories((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };
  const addCategory = () => {
    const category = onCreateCategory(newCategoryName);
    if (category) {
      setSelectedCategories((current) => current.includes(category.id) ? current : [...current, category.id]);
      setNewCategoryName('');
      setShowCategoryInput(false);
    }
  };

  return (
    <Modal transparent visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.modalRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessibilityLabel="Close add title sheet" style={styles.scrim} onPress={onClose} />
        <View style={[styles.sheet, { height: Math.min(574, height * 0.82), paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.sheetHandle} />
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
            <View style={styles.titleRow}>
              <PosterPlaceholder posterUrl={title.posterUrl} />
              <View style={styles.titleMeta}>
                <Text numberOfLines={1} style={styles.titleRowTitle}>{title.name}</Text>
                <Text style={styles.titleRowSub}>{title.year} · {title.kind === 'series' ? 'Series' : 'Movie'}</Text>
              </View>
            </View>

            <TitleAbout title={title} />

            <Text style={styles.sheetLabel}>Status</Text>
            <View style={styles.pillGroup}>
              {statusOptions.map((option) => (
                <Pill key={option.key} label={option.label} selected={status === option.key} onPress={() => setStatus(option.key)} compact />
              ))}
            </View>

            <Text style={[styles.sheetLabel, styles.categoryLabel]}>Categories</Text>
            <View style={styles.pillGroup}>
              {categories.map((category) => (
                <Pill key={category.id} label={category.name} selected={selectedCategories.includes(category.id)} onPress={() => toggleCategory(category.id)} compact />
              ))}
              <Pill label="+ New category" selected={false} onPress={() => setShowCategoryInput((current) => !current)} compact />
            </View>
            {showCategoryInput ? (
              <View style={styles.inlineCategoryForm}>
                <TextInput
                  autoFocus
                  value={newCategoryName}
                  onChangeText={setNewCategoryName}
                  onSubmitEditing={addCategory}
                  placeholder="Category name"
                  placeholderTextColor={palette.muted}
                  returnKeyType="done"
                  style={styles.categoryInput}
                />
                <Pressable accessibilityRole="button" onPress={addCategory} style={styles.inlineCreateButton}>
                  <Text style={styles.inlineCreateText}>Add</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.favoriteRow}>
              <Text style={styles.sheetLabel}>Add to favorites</Text>
              <Switch
                value={favoriteValue}
                onValueChange={(value) => { setFavorite(value); setFavoriteTouched(true); }}
                trackColor={{ false: palette.line, true: palette.blue }}
                thumbColor={palette.white}
                accessibilityLabel="Add to favorites"
              />
            </View>
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            onPress={() => onSave(status, selectedCategories, favoriteValue)}
            style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
            <Text style={styles.saveButtonText}>{tracking ? 'Save changes' : 'Save to watchlist'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function CategoryNameDialog({
  visible,
  onClose,
  onCreate,
}: {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string) => boolean;
}) {
  const { styles, palette } = useMovieStyles();
  const [name, setName] = useState('');
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogRoot}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close category dialog" />
        <View style={styles.dialog}>
          <Text style={styles.dialogTitle}>New category</Text>
          <TextInput
            autoFocus
            value={name}
            onChangeText={setName}
            onSubmitEditing={() => { if (onCreate(name)) onClose(); }}
            placeholder="Category name"
            placeholderTextColor={palette.muted}
            returnKeyType="done"
            style={styles.categoryInput}
          />
          <View style={styles.dialogActions}>
            <Pressable onPress={onClose} style={styles.dialogAction}><Text style={styles.dialogCancel}>Cancel</Text></Pressable>
            <Pressable onPress={() => { if (onCreate(name)) onClose(); }} style={[styles.dialogAction, styles.dialogPrimary]}>
              <Text style={styles.dialogPrimaryText}>Create</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function useMovieStyles() {
  const palette = usePalette();
  const styles = useMemo(() => makeMovieStyles(palette), [palette]);
  return { palette, styles };
}

function makeMovieStyles(palette: typeof LightPalette) {
return StyleSheet.create({
  screenHeading: { color: palette.ink, fontSize: 28, fontWeight: '700', letterSpacing: -0.4 },
  sectionHeading: { color: palette.ink, fontSize: 18, fontWeight: '600' },
  titleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 96, gap: 14 },
  titleMeta: { flex: 1, minWidth: 0, alignSelf: 'stretch', justifyContent: 'center' },
  titleRowTitle: { color: palette.ink, fontSize: 16, fontWeight: '600' },
  titleRowSub: { color: palette.muted, fontSize: 13, marginTop: 7 },
  titleRowProgress: { color: palette.blue, fontSize: 12, marginTop: 5 },
  movieDetails: { backgroundColor: palette.soft, borderRadius: 14, padding: 12, marginTop: 8, marginBottom: 18 },
  movieDetailsHeading: { color: palette.ink, fontSize: 14, fontWeight: '700', marginBottom: 10 },
  movieFacts: { flexDirection: 'row', gap: 8 },
  movieFact: { flex: 1, borderRadius: 9, backgroundColor: palette.white, paddingHorizontal: 8, paddingVertical: 7 },
  movieFactValue: { color: palette.ink, fontSize: 13, fontWeight: '700' },
  movieFactLabel: { color: palette.muted, fontSize: 10, marginTop: 3 },
  movieOverview: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 10 },
  compactOverview: { marginTop: 5 },
  moreText: { color: palette.blue, fontSize: 12, fontWeight: '600', marginTop: 4 },
  addButton: { minWidth: 68, height: 34, borderRadius: 18, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  addedButton: { backgroundColor: palette.line },
  addButtonText: { color: palette.white, fontWeight: '600', fontSize: 13 },
  addedButtonText: { color: palette.ink },
  removeFromCategoryButton: { minHeight: 36, borderRadius: 18, paddingHorizontal: 11, justifyContent: 'center', backgroundColor: palette.line },
  removeFromCategoryText: { color: palette.ink, fontSize: 12, fontWeight: '600' },
  pill: { backgroundColor: palette.line, minHeight: 32, borderRadius: 18, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  pillSelected: { backgroundColor: palette.ink },
  pillCompact: { minHeight: 32, paddingHorizontal: 12 },
  pillText: { color: palette.ink, fontSize: 13, fontWeight: '600' },
  pillTextSelected: { color: palette.white },
  pillTextCompact: { fontSize: 13 },
  pressed: { opacity: 0.78 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,24,28,0.48)' },
  sheet: { width: '100%', maxWidth: 500, alignSelf: 'center', backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12 },
  sheetHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', backgroundColor: palette.line, marginBottom: 12 },
  sheetContent: { paddingBottom: 12 },
  sheetLabel: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  pillGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  categoryLabel: { marginTop: 24 },
  favoriteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, minHeight: 40 },
  inlineCategoryForm: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  categoryInput: { flex: 1, minHeight: 44, borderRadius: 10, backgroundColor: palette.soft, paddingHorizontal: 14, color: palette.ink, fontSize: 15 },
  inlineCreateButton: { backgroundColor: palette.ink, borderRadius: 10, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  inlineCreateText: { color: palette.white, fontWeight: '600' },
  saveButton: { height: 52, borderRadius: 12, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  saveButtonText: { color: palette.white, fontSize: 15, fontWeight: '600' },
  dialogRoot: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 360, backgroundColor: palette.white, borderRadius: 18, padding: 20, gap: 16 },
  dialogTitle: { color: palette.ink, fontSize: 20, fontWeight: '700' },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  dialogAction: { borderRadius: 10, minHeight: 42, paddingHorizontal: 16, justifyContent: 'center' },
  dialogPrimary: { backgroundColor: palette.blue },
  dialogCancel: { color: palette.muted, fontWeight: '600' },
  dialogPrimaryText: { color: palette.white, fontWeight: '600' },
});
}
