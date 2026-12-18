import AsyncStorage from '@react-native-async-storage/async-storage';

const PROFILE_KEY = 'watchlog.profile';

export type UserProfile = { name: string; avatarUri: string | null };

export const DEFAULT_PROFILE: UserProfile = { name: 'My profile', avatarUri: null };

export async function loadUserProfile(): Promise<UserProfile> {
  try {
    const stored = await AsyncStorage.getItem(PROFILE_KEY);
    if (!stored) return DEFAULT_PROFILE;
    const parsed = JSON.parse(stored) as Partial<UserProfile>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : DEFAULT_PROFILE.name,
      avatarUri: typeof parsed.avatarUri === 'string' ? parsed.avatarUri : null,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}
