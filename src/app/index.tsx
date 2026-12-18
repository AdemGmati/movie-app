import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import AppLoadingScreen from '@/components/app-loading-screen';
import WelcomeScreen from '@/components/welcome-screen';

const WELCOME_SEEN_KEY = 'watchlog.welcome-seen';
const MIN_LOADING_MS = 2000;

export default function IndexScreen() {
  const [showWelcome, setShowWelcome] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(WELCOME_SEEN_KEY).catch(() => null),
      new Promise<void>((resolve) => setTimeout(resolve, MIN_LOADING_MS)),
    ])
      .then((value) => {
        if (!active) return;
        if (value[0] === 'true') router.replace('/(tabs)');
        else setShowWelcome(true);
      })
      .catch(() => { if (active) setShowWelcome(true); });
    return () => { active = false; };
  }, []);

  const getStarted = async () => {
    try {
      await AsyncStorage.setItem(WELCOME_SEEN_KEY, 'true');
    } catch {
      // Continue into the app if storage is temporarily unavailable.
    }
    setShowWelcome(false);
    router.replace('/(tabs)');
  };

  if (showWelcome === null) {
    return <AppLoadingScreen />;
  }

  return showWelcome ? <WelcomeScreen onGetStarted={getStarted} /> : <AppLoadingScreen />;
}
