import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Color } from '@/core/chess';
import { BOTS, formatBotRating, getEngineInfo, isStockfishAvailable, type BotProfile } from '@/core/engine';
import { useGames, type GameMode } from '@/store/games';
import { useSettings } from '@/store/settings';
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
  const stockfish = isStockfishAvailable();
  const engine = getEngineInfo(stockfish ? 'stockfish' : 'mock-random');
  const botId = useSettings((s) => s.lastBotId);
  const setSetting = useSettings((s) => s.set);

  const start = () => {
    const playerColor: Color = mode === 'local' ? 'w' : side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
    const id = createGame(
      mode === 'local'
        ? { mode, playerColor }
        : stockfish
          ? { mode, playerColor, engineId: 'stockfish', botId }
          : { mode, playerColor, engineId: 'mock-random' },
    );
    router.replace({ pathname: '/game/[id]', params: { id } });
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingBottom: insets.bottom + Spacing.lg }]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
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
              {stockfish ? (
                <View style={styles.group}>
                  <AppText variant="footnote" color="textSecondary">
                    OPPONENT
                  </AppText>
                  <View style={styles.bots} accessibilityRole="radiogroup">
                    {BOTS.map((bot) => (
                      <BotRow
                        key={bot.id}
                        bot={bot}
                        selected={bot.id === botId}
                        onPress={() => setSetting('lastBotId', bot.id)}
                      />
                    ))}
                  </View>
                  <AppText variant="footnote" color="textTertiary">
                    Ratings are approximate: the bots are tuned against each other, not against people. Powered by{' '}
                    {engine.name}, running on your device.
                  </AppText>
                </View>
              ) : (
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
                        {engine.description} Real bots run in the web version.
                      </AppText>
                      {engine.isPlaceholder ? <Badge label="Test opponent" tone="warning" /> : null}
                    </View>
                  </Card>
                </View>
              )}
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
      </ScrollView>

      <View style={[styles.inner, styles.startRow]}>
        <Button title="Start game" size="lg" icon="play.fill" onPress={start} fullWidth />
      </View>
    </View>
  );
}

function BotRow({ bot, selected, onPress }: { bot: BotProfile; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${bot.name}, level ${bot.level}, ${formatBotRating(bot)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botRow,
        {
          backgroundColor: selected ? theme.accentSoft : theme.surface,
          borderColor: selected ? theme.accent : theme.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      <View style={[styles.level, { backgroundColor: selected ? theme.accent : theme.surfaceMuted }]}>
        <AppText variant="headline" weight="700" style={{ color: selected ? '#fff' : theme.textSecondary }}>
          {bot.level}
        </AppText>
      </View>
      <View style={styles.flex}>
        <View style={styles.botTitle}>
          <AppText variant="headline">{bot.name}</AppText>
          <AppText variant="footnote" color="textSecondary" tabular>
            {formatBotRating(bot)}
          </AppText>
        </View>
        <AppText variant="footnote" color="textSecondary" numberOfLines={selected ? undefined : 1}>
          {bot.description}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: Spacing.lg },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  startRow: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  bots: { gap: Spacing.sm },
  botRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
  },
  level: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  botTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.sm },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.xl },
  group: { gap: Spacing.sm },
  opponent: { flexDirection: 'row', gap: Spacing.lg, alignItems: 'center' },
  opIcon: { width: 48, height: 48, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 4 },
});
