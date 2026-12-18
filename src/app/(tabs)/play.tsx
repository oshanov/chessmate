import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BOTS, getEngineInfo, isStockfishAvailable } from '@/core/engine';
import { ComingSoonCard } from '@/features/play/coming-soon-card';
import { ModeCard } from '@/features/play/mode-card';
import { GameHistoryRows } from '@/features/profile/game-history-list';
import { sortedGames, useGames } from '@/store/games';
import { Badge } from '@/ui/badge';
import { ListSection } from '@/ui/list';
import { Screen } from '@/ui/screen';
import { AppText } from '@/ui/text';
import { Spacing } from '@/theme';

export default function PlayScreen() {
  const games = useGames((s) => s.games);
  const ongoing = sortedGames(games).filter((g) => !g.outcome);
  const stockfish = isStockfishAvailable();
  const engine = getEngineInfo(stockfish ? 'stockfish' : 'mock-random');

  return (
    <Screen title="Play" subtitle="Start a new game or pick one up.">
      <View style={styles.section}>
        <ModeCard
          icon="cpu"
          title="Versus computer"
          description={
            stockfish
              ? `${BOTS.length} bots from beginner to full-strength Stockfish, with hints when you get stuck.`
              : engine.description
          }
          badge={engine.isPlaceholder ? <Badge label="Test opponent" tone="warning" /> : undefined}
          onPress={() => router.push({ pathname: '/new-game', params: { mode: 'bot' } })}
        />
        <ModeCard
          icon="person.2.fill"
          title="Pass & Play"
          description="Play a friend on this device. Flip the board any time."
          onPress={() => router.push({ pathname: '/new-game', params: { mode: 'local' } })}
        />
      </View>

      {ongoing.length > 0 ? (
        <ListSection title="Games in progress">
          <GameHistoryRows games={ongoing} />
        </ListSection>
      ) : null}

      <View style={styles.section}>
        <AppText variant="title2" accessibilityRole="header">
          Coming later
        </AppText>
        <ComingSoonCard
          icon="chart.bar"
          title="Game review"
          description="Move-by-move analysis with mistakes and blunders marked."
        />
        <ComingSoonCard icon="timer" title="Time controls" description="Bullet, blitz and rapid clocks." />
        <ComingSoonCard icon="globe" title="Online play" description="Rated games against other players." />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.md },
});
