import AppTabs from '@/components/app-tabs';
import { WatchlistProvider } from '@/providers/watchlist-provider';

export default function TabLayout() {
  return (
    <WatchlistProvider>
      <AppTabs />
    </WatchlistProvider>
  );
}
