import { useCallback, useMemo, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryNameDialog, TitleRow } from '@/components/movie-ui';
import { useWatchlist } from '@/providers/watchlist-provider';
import { usePalette } from '@/providers/theme-provider';
import { DEFAULT_PROFILE, loadUserProfile, type UserProfile } from '@/services/profile';
import type { WatchStatus } from '@/types/watchlist';

type CategorySelection = { id: string; name: string; favoriteOnly?: boolean } | null;

export default function ProfileScreen() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  const { catalog, categories, trackedTitles, createCategory, deleteCategory, removeTitleFromWatchlist } = useWatchlist();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategorySelection>(null);
  const [selectedStatus, setSelectedStatus] = useState<WatchStatus | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<{ id: string; name: string } | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  useFocusEffect(useCallback(() => {
    let active = true;
    loadUserProfile().then((profile) => { if (active) setUserProfile(profile); });
    return () => { active = false; };
  }, []));
  const counts = {
    watched: trackedTitles.filter((item) => item.status === 'watched').length,
    watching: trackedTitles.filter((item) => item.status === 'watching').length,
    want: trackedTitles.filter((item) => item.status === 'want').length,
  };
  const selectedTitles = useMemo(() => {
    if (selectedStatus) {
      return trackedTitles
        .filter((item) => item.status === selectedStatus)
        .map((tracking) => ({ tracking, title: catalog.find((title) => title.id === tracking.titleId) }))
        .filter((entry): entry is typeof entry & { title: NonNullable<typeof entry.title> } => Boolean(entry.title));
    }
    if (!selectedCategory) return [];
    return trackedTitles
      .filter((item) => selectedCategory.favoriteOnly ? item.favorite : item.categories.includes(selectedCategory.id))
      .map((tracking) => ({ tracking, title: catalog.find((title) => title.id === tracking.titleId) }))
      .filter((entry): entry is typeof entry & { title: NonNullable<typeof entry.title> } => Boolean(entry.title));
  }, [catalog, selectedCategory, selectedStatus, trackedTitles]);

  const openCategory = (category: CategorySelection) => setSelectedCategory(category);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileHeader}>
          {userProfile.avatarUri ? <Image source={{ uri: userProfile.avatarUri }} style={styles.avatar} /> : <View style={styles.avatar}><Text style={styles.avatarText}>{userProfile.name.trim().charAt(0).toLocaleUpperCase()}</Text></View>}
          <View>
            <Text style={styles.username}>{userProfile.name}</Text>
            <Text style={styles.friendsText}>Your local watchlist</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => router.push('/settings')} style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}>
            <Text style={styles.settingsGlyph}>⚙</Text>
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <StatCard styles={styles} count={counts.watched} label="Watched" onPress={() => { setSelectedCategory(null); setSelectedStatus('watched'); }} />
          <StatCard styles={styles} count={counts.watching} label="Watching" onPress={() => { setSelectedCategory(null); setSelectedStatus('watching'); }} />
          <StatCard styles={styles} count={counts.want} label="Want" onPress={() => { setSelectedCategory(null); setSelectedStatus('want'); }} />
        </View>

        <Text style={styles.sectionHeading}>My categories</Text>
        <Pressable onPress={() => openCategory({ id: 'favorites', name: 'Favorites', favoriteOnly: true })} style={({ pressed }) => [styles.categoryRow, pressed && styles.pressed]}>
          <Text style={styles.categoryName}>Favorites</Text>
          <Text style={styles.categoryCount}>{trackedTitles.filter((item) => item.favorite).length} titles · built-in</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
        {categories.map((category) => (
          <Pressable
            key={category.id}
            onPress={() => openCategory({ id: category.id, name: category.name })}
            onLongPress={() => setCategoryToDelete(category)}
            delayLongPress={450}
            accessibilityRole="button"
            accessibilityHint="Open category. Long press to delete it."
            style={({ pressed }) => [styles.categoryRow, pressed && styles.pressed]}>
            <Text numberOfLines={1} style={styles.categoryName}>{category.name}</Text>
            <Text style={styles.categoryCount}>{trackedTitles.filter((item) => item.categories.includes(category.id)).length} titles</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setShowCreateDialog(true)} style={({ pressed }) => [styles.newCategoryButton, pressed && styles.pressed]}>
          <Text style={styles.newCategoryText}>+ New category</Text>
        </Pressable>
      </ScrollView>

      <CategoryNameDialog
        key={showCreateDialog ? 'open' : 'closed'}
        visible={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onCreate={(name) => Boolean(createCategory(name))}
      />

      <Modal transparent visible={categoryToDelete !== null} animationType="fade" onRequestClose={() => setCategoryToDelete(null)}>
        <View style={styles.confirmRoot}>
          <Pressable style={styles.scrim} onPress={() => setCategoryToDelete(null)} accessibilityLabel="Cancel category deletion" />
          <View style={styles.confirmDialog}>
            <Text style={styles.confirmTitle}>Delete {categoryToDelete?.name}?</Text>
            <Text style={styles.confirmBody}>Every title in this category will be removed from your watchlist and will show Add in Search.</Text>
            <View style={styles.confirmActions}>
              <Pressable onPress={() => setCategoryToDelete(null)} style={styles.cancelAction}>
                <Text style={styles.cancelActionText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (categoryToDelete) deleteCategory(categoryToDelete.id);
                  setCategoryToDelete(null);
                }}
                style={styles.deleteAction}>
                <Text style={styles.deleteActionText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal transparent visible={selectedCategory !== null || selectedStatus !== null} animationType="slide" onRequestClose={() => { setSelectedCategory(null); setSelectedStatus(null); }}>
        <View style={styles.categoryModalRoot}>
          <Pressable style={styles.scrim} onPress={() => { setSelectedCategory(null); setSelectedStatus(null); }} accessibilityLabel="Close list" />
          <View style={styles.categoryModal}>
            <View style={styles.modalHeadingRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{selectedStatus ? statusLabels[selectedStatus] : selectedCategory?.name}</Text>
                <Text style={styles.categoryCount}>{selectedTitles.length} titles</Text>
              </View>
              <Pressable onPress={() => { setSelectedCategory(null); setSelectedStatus(null); }} hitSlop={12} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>×</Text>
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.categoryTitleList} showsVerticalScrollIndicator={false}>
              {selectedTitles.map(({ title, tracking }) => (
                <TitleRow
                  key={title.id}
                  title={title}
                  tracking={tracking}
                  onRemove={() => removeTitleFromWatchlist(title.id)}
                />
              ))}
              {selectedTitles.length === 0 ? <Text style={styles.emptyText}>No titles in this list yet.</Text> : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const statusLabels: Record<WatchStatus, string> = { watched: 'Watched', watching: 'Watching', want: 'Want to watch' };

function StatCard({ styles, count, label, onPress }: { styles: ReturnType<typeof makeStyles>; count: number; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Show ${count} ${label.toLowerCase()} titles`} onPress={onPress} style={({ pressed }) => [styles.statCard, pressed && styles.pressed]}>
      <Text style={styles.statCount}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

function makeStyles(palette: ReturnType<typeof usePalette>) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.white },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24, maxWidth: 470, width: '100%', alignSelf: 'center' },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 },
  settingsButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
  settingsGlyph: { color: palette.ink, fontSize: 24 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: palette.poster, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: palette.muted, fontSize: 26, fontWeight: '600' },
  username: { color: palette.ink, fontSize: 22, fontWeight: '700' },
  friendsText: { color: palette.muted, fontSize: 13, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  statCard: { flex: 1, height: 72, backgroundColor: palette.soft, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'space-between' },
  statCount: { color: palette.ink, fontSize: 22, fontWeight: '700' },
  statLabel: { color: palette.muted, fontSize: 12 },
  sectionHeading: { color: palette.ink, fontSize: 18, fontWeight: '600', marginBottom: 14 },
  categoryRow: { height: 62, backgroundColor: palette.soft, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center', marginBottom: 10 },
  categoryName: { color: palette.ink, fontSize: 15, fontWeight: '600', paddingRight: 34 },
  categoryCount: { color: palette.muted, fontSize: 12, marginTop: 3 },
  chevron: { position: 'absolute', right: 16, top: 14, color: palette.muted, fontSize: 24 },
  newCategoryButton: { alignSelf: 'flex-start', height: 32, paddingHorizontal: 12, backgroundColor: palette.line, borderRadius: 18, justifyContent: 'center', marginTop: 10 },
  newCategoryText: { color: palette.ink, fontSize: 13, fontWeight: '600' },
  pressed: { opacity: 0.75 },
  categoryModalRoot: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23,24,28,0.48)' },
  confirmRoot: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmDialog: { width: '100%', maxWidth: 360, borderRadius: 18, backgroundColor: palette.white, padding: 20 },
  confirmTitle: { color: palette.ink, fontSize: 19, fontWeight: '700' },
  confirmBody: { color: palette.muted, fontSize: 14, lineHeight: 20, marginTop: 10 },
  confirmActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 22 },
  cancelAction: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 16 },
  cancelActionText: { color: palette.muted, fontSize: 14, fontWeight: '600' },
  deleteAction: { minHeight: 42, borderRadius: 10, backgroundColor: '#c93434', justifyContent: 'center', paddingHorizontal: 18 },
  deleteActionText: { color: palette.white, fontSize: 14, fontWeight: '700' },
  categoryModal: { maxHeight: '75%', minHeight: 300, backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 24 },
  modalHeadingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  modalTitle: { color: palette.ink, fontSize: 22, fontWeight: '700' },
  closeButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: palette.soft },
  closeButtonText: { color: palette.ink, fontSize: 26, lineHeight: 28 },
  categoryTitleList: { gap: 12, paddingBottom: 8 },
  emptyText: { color: palette.muted, fontSize: 14, paddingVertical: 18 },
});
}
