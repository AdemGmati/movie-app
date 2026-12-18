import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePalette } from '@/providers/theme-provider';
import { DEFAULT_PROFILE, loadUserProfile, saveUserProfile } from '@/services/profile';

export default function SettingsScreen() {
  const palette = usePalette();
  const styles = makeStyles(palette);
  const [name, setName] = useState(DEFAULT_PROFILE.name);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUserProfile().then((profile) => {
      setName(profile.name);
      setAvatarUri(profile.avatarUri);
      setLoading(false);
    });
  }, []);

  const chooseAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (!result.canceled) setAvatarUri(result.assets[0]?.uri ?? null);
    } catch {
      Alert.alert('Could not open photos', 'Please try selecting your profile photo again.');
    }
  };

  const save = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert('Name required', 'Enter a name for your profile.');
      return;
    }
    setSaving(true);
    try {
      await saveUserProfile({ name: trimmedName, avatarUri });
      router.back();
    } catch {
      Alert.alert('Could not save profile', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Account</Text>
      </View>

      {loading ? <ActivityIndicator color={palette.blue} style={styles.loading} /> : (
        <View style={styles.content}>
          <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={chooseAvatar} style={({ pressed }) => [styles.avatarButton, pressed && styles.pressed]}>
            {avatarUri ? <Image source={{ uri: avatarUri }} style={styles.avatar} /> : <View style={[styles.avatar, styles.avatarPlaceholder]}><Text style={styles.avatarInitial}>{name.trim().charAt(0).toLocaleUpperCase()}</Text></View>}
            <Text style={styles.changePhoto}>Change photo</Text>
          </Pressable>

          <Text style={styles.fieldLabel}>Profile name</Text>
          <TextInput
            accessibilityLabel="Profile name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={palette.muted}
            maxLength={40}
            autoCapitalize="words"
            returnKeyType="done"
            style={styles.nameInput}
          />

          <Pressable accessibilityRole="button" disabled={saving} onPress={save} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed, saving && styles.disabled]}>
            {saving ? <ActivityIndicator color={palette.white} /> : <Text style={styles.saveText}>Save changes</Text>}
          </Pressable>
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
  content: { width: '100%', maxWidth: 470, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 32 },
  loading: { marginTop: 60 },
  avatarButton: { alignSelf: 'center', alignItems: 'center', gap: 10, marginBottom: 38 },
  avatar: { width: 112, height: 112, borderRadius: 56 },
  avatarPlaceholder: { backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: palette.blue, fontSize: 42, fontWeight: '700' },
  changePhoto: { color: palette.blue, fontSize: 14, fontWeight: '600' },
  fieldLabel: { color: palette.ink, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  nameInput: { height: 52, borderWidth: 1, borderColor: palette.line, borderRadius: 12, paddingHorizontal: 14, color: palette.ink, fontSize: 16 },
  saveButton: { height: 52, borderRadius: 12, backgroundColor: palette.blue, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  saveText: { color: palette.white, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.65 },
});
}
