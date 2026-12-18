import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ContinueCard } from '@/features/home/continue-card';
import { ModeCard } from '@/features/play/mode-card';
import { GameHistoryRows } from '@/features/profile/game-history-list';
import { StatsRow } from '@/features/profile/stats-row';
import { botStats, latestUnfinished, sortedGames, useGames } from '@/store/games';
import { ListSection } from '@/ui/list';
import { Screen } from '@/ui/screen';
import { AppText } from '@/ui/text';
import { Spacing } from '@/theme';

export default function HomeScreen() {
  const games = useGames((s) => s.games);
  const current = latestUnfinished(games);
  const recent = sortedGames(games)
    .filter((g) => g.id !== current?.id)
    .slice(0, 3);
  const stats = botStats(games);

  return (
    <Screen title="ChessMate" subtitle={greeting()}>
      {current ? (
        <View style={styles.section}>
          <SectionTitle>Continue</SectionTitle>
          <ContinueCard game={current} />
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionTitle>Quick start</SectionTitle>
        <ModeCard
          icon="cpu"
          title="Play the computer"
          description="Practice against a test opponent while real engines are on the way."
          onPress={() => router.push({ pathname: '/new-game', params: { mode: 'bot' } })}
        />
        <ModeCard
          icon="person.2.fill"
          title="Pass & Play"
          description="Two players, one device."
          onPress={() => router.push({ pathname: '/new-game', params: { mode: 'local' } })}
        />
      </View>

      <View style={styles.section}>
        <SectionTitle>Your stats vs computer</SectionTitle>
        <StatsRow stats={stats} />
      </View>

      {recent.length > 0 ? (
        <ListSection title="Recent games">
          <GameHistoryRows games={recent} />
        </ListSection>
      ) : null}
    </Screen>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <AppText variant="title2" accessibilityRole="header">
      {children}
    </AppText>
  );
}

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return 'Late-night chess?';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const styles = StyleSheet.create({
  section: { gap: Spacing.md },
});
