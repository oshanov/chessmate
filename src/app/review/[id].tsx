import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ReviewScreen } from '@/features/review/review-screen';
import { useGames, useGamesHydrated } from '@/store/games';
import { Button } from '@/ui/button';
import { AppText } from '@/ui/text';
import { Spacing, useTheme } from '@/theme';

export default function ReviewRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hydrated = useGamesHydrated();
  const game = useGames((s) => (id ? s.games[id] : undefined));
  const theme = useTheme();

  if (game?.outcome) return <ReviewScreen key={game.id} game={game} />;

  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Game review' }} />
      {game ? (
        <>
          <AppText variant="title2">Game in progress</AppText>
          <AppText color="textSecondary" align="center">
            Finish or resign the game to review it.
          </AppText>
          <Button
            title="Back to the game"
            onPress={() => router.replace({ pathname: '/game/[id]', params: { id: game.id } })}
          />
        </>
      ) : hydrated ? (
        <>
          <AppText variant="title2">Game not found</AppText>
          <AppText color="textSecondary" align="center">
            It may have been deleted from this device.
          </AppText>
          <Button title="Back to Play" onPress={() => router.replace('/play')} />
        </>
      ) : (
        <ActivityIndicator />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.xl },
});
