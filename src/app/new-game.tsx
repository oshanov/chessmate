import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Color } from '@/core/chess';
import { getEngineInfo } from '@/core/engine';
import { useGames, type GameMode } from '@/store/games';
import { Badge } from '@/ui/badge';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { Icon } from '@/ui/icon';
import { Segmented } from '@/ui/segmented';
import { AppText } from '@/ui/text';
import { MaxContentWidth, Radius, Spacing, useTheme } from '@/theme';

type SideChoice = 'w' | 'random' | 'b';

export default function NewGameScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const createGame = useGames((s) => s.createGame);
  const [mode, setMode] = useState<GameMode>(params.mode === 'local' ? 'local' : 'bot');
  const [side, setSide] = useState<SideChoice>('w');
  const engine = getEngineInfo();

  const start = () => {
    const playerColor: Color = mode === 'local' ? 'w' : side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
    const id = createGame({ mode, playerColor, engineId: mode === 'bot' ? 'mock-random' : undefined });
    router.replace({ pathname: '/game/[id]', params: { id } });
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingBottom: insets.bottom + Spacing.lg }]}>
      <View style={styles.inner}>
        <Segmented
          accessibilityLabel="Game mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'bot', label: 'Computer' },
            { value: 'local', label: 'Pass & Play' },
          ]}
        />

        {mode === 'bot' ? (
          <>
            <View style={styles.group}>
              <AppText variant="footnote" color="textSecondary">
                OPPONENT
              </AppText>
              <Card style={styles.opponent}>
                <View style={[styles.opIcon, { backgroundColor: theme.surfaceMuted }]}>
                  <Icon name="cpu" size={24} color="textSecondary" />
                </View>
                <View style={styles.flex}>
                  <AppText variant="headline">{engine.name}</AppText>
                  <AppText variant="footnote" color="textSecondary">
                    {engine.description}
                  </AppText>
                  {engine.isPlaceholder ? <Badge label="Test opponent" tone="warning" /> : null}
                </View>
              </Card>
            </View>
            <View style={styles.group}>
              <AppText variant="footnote" color="textSecondary">
                PLAY AS
              </AppText>
              <Segmented
                accessibilityLabel="Your side"
                value={side}
                onChange={setSide}
                options={[
                  { value: 'w', label: 'White' },
                  { value: 'random', label: 'Random' },
                  { value: 'b', label: 'Black' },
                ]}
              />
            </View>
          </>
        ) : (
          <Card style={styles.opponent}>
            <View style={[styles.opIcon, { backgroundColor: theme.accentSoft }]}>
              <Icon name="person.2.fill" size={22} color="accent" />
            </View>
            <AppText color="textSecondary" style={styles.flex}>
              White moves first. Hand the phone over after each move, or flip the board from the toolbar.
            </AppText>
          </Card>
        )}
      </View>

      <View style={styles.inner}>
        <Button title="Start game" size="lg" icon="play.fill" onPress={start} fullWidth />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.xl },
  group: { gap: Spacing.sm },
  opponent: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'center' },
  opIcon: { width: 48, height: 48, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 4 },
});
