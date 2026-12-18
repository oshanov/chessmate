import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { GameScreen } from '@/features/game/game-screen';
import { useGames, useGamesHydrated } from '@/store/games';
import { Button } from '@/ui/button';
import { AppText } from '@/ui/text';
import { Spacing, useTheme } from '@/theme';

export default function GameRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const hydrated = useGamesHydrated();
  const game = useGames((s) => (id ? s.games[id] : undefined));
  const theme = useTheme();

  if (game) return <GameScreen key={game.id} game={game} />;

  return (
    <View style={[styles.center, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ title: 'Game' }} />
      {hydrated ? (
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
