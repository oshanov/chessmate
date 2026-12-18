import Constants from 'expo-constants';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GameHistoryRows } from '@/features/profile/game-history-list';
import { StatsRow } from '@/features/profile/stats-row';
import { botStats, sortedGames, useGames } from '@/store/games';
import { Card } from '@/ui/card';
import { Icon } from '@/ui/icon';
import { ListRow, ListSection } from '@/ui/list';
import { Screen } from '@/ui/screen';
import { AppText } from '@/ui/text';
import { Radius, Spacing, useTheme } from '@/theme';

const HISTORY_LIMIT = 20;

export default function ProfileScreen() {
  const theme = useTheme();
  const games = useGames((s) => s.games);
  const history = sortedGames(games).slice(0, HISTORY_LIMIT);

  return (
    <Screen title="Profile">
      <Card style={styles.profile}>
        <View style={[styles.avatar, { backgroundColor: theme.accentSoft }]}>
          <Icon name="person.fill" size={30} color="accent" />
        </View>
        <View style={styles.profileText}>
          <AppText variant="title2">Player</AppText>
          <AppText variant="footnote" color="textSecondary">
            Local profile. Games are stored on this device.
          </AppText>
        </View>
      </Card>

      <StatsRow stats={botStats(games)} />

      <ListSection
        title="Game history"
        footer={history.length === 0 ? 'Finished and ongoing games appear here.' : undefined}>
        {history.length > 0 ? (
          <GameHistoryRows games={history} />
        ) : (
          <ListRow
            title="No games yet"
            subtitle="Start one from the Play tab."
            icon="clock"
            iconColor="textTertiary"
            last
          />
        )}
      </ListSection>

      <ListSection>
        <ListRow title="Settings" icon="gearshape" chevron onPress={() => router.push('/settings')} last />
      </ListSection>

      <ListSection title="About" footer="Chess pieces: Chessnut by Alexis Luengas, Apache License 2.0.">
        <ListRow
          title="Version"
          value={Constants.expoConfig?.version ?? '—'}
          icon="info.circle"
          iconColor="textSecondary"
          last
        />
      </ListSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  avatar: { width: 60, height: 60, borderRadius: Radius.xl, alignItems: 'center', justifyContent: 'center' },
  profileText: { flex: 1, gap: 2 },
});
