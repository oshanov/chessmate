import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { START_FEN, piecesBySquare, replay } from '@/core/chess';
import { confirmAction } from '@/lib/confirm';
import { useGames } from '@/store/games';
import { useSettings, type ColorSchemePreference } from '@/store/settings';
import { ChessBoard } from '@/ui/board';
import { Icon } from '@/ui/icon';
import { ListRow, ListSection, SwitchRow } from '@/ui/list';
import { Segmented } from '@/ui/segmented';
import { AppText } from '@/ui/text';
import { BoardThemeList, BoardThemes, MaxContentWidth, Radius, Spacing, useTheme, type BoardThemeId } from '@/theme';

const PREVIEW_POSITION = piecesBySquare(replay(['e2e4', 'e7e5', 'g1f3', 'b8c6'], START_FEN));

export default function SettingsScreen() {
  const theme = useTheme();
  const s = useSettings();
  const clearHistory = useGames((st) => st.clearHistory);

  const confirmClear = () =>
    confirmAction({
      title: 'Delete all games?',
      message: 'Your game history and stats on this device will be removed.',
      confirmLabel: 'Delete',
      onConfirm: clearHistory,
    });

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}>
      <View style={styles.inner}>
        <ListSection title="Appearance">
          <View style={styles.padded}>
            <Segmented<ColorSchemePreference>
              accessibilityLabel="Appearance"
              value={s.colorScheme}
              onChange={(v) => s.set('colorScheme', v)}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </View>
        </ListSection>

        <ListSection title="Board">
          <View style={styles.preview}>
            <ChessBoard
              size={160}
              position={PREVIEW_POSITION}
              orientation="w"
              showCoordinates={s.showCoordinates}
              lastMove={s.highlightLastMove ? { from: 'b8', to: 'c6' } : null}
            />
            <View style={styles.swatches}>
              {BoardThemeList.map((bt) => (
                <ThemeSwatch
                  key={bt.id}
                  id={bt.id}
                  selected={s.boardTheme === bt.id}
                  onPress={() => s.set('boardTheme', bt.id)}
                />
              ))}
            </View>
          </View>
        </ListSection>

        <ListSection title="Gameplay">
          <SwitchRow
            title="Coordinates"
            icon="textformat.abc"
            value={s.showCoordinates}
            onValueChange={(v) => s.set('showCoordinates', v)}
          />
          <SwitchRow
            title="Show legal moves"
            icon="circle.grid.3x3"
            value={s.showLegalMoves}
            onValueChange={(v) => s.set('showLegalMoves', v)}
          />
          <SwitchRow
            title="Highlight last move"
            icon="square.dashed"
            value={s.highlightLastMove}
            onValueChange={(v) => s.set('highlightLastMove', v)}
          />
          <SwitchRow
            title="Always promote to queen"
            icon="crown"
            value={s.autoQueen}
            onValueChange={(v) => s.set('autoQueen', v)}
          />
          <SwitchRow
            title="Evaluation bar vs bots"
            icon="chart.bar"
            value={s.showEvalBar}
            onValueChange={(v) => s.set('showEvalBar', v)}
          />
          <SwitchRow
            title="Haptics"
            icon="iphone.radiowaves.left.and.right"
            value={s.haptics}
            onValueChange={(v) => s.set('haptics', v)}
            last
          />
        </ListSection>

        <ListSection title="About">
          <ListRow title="About & licenses" icon="info.circle" chevron onPress={() => router.push('/about')} last />
        </ListSection>

        <ListSection title="Data">
          <ListRow title="Reset settings" icon="arrow.counterclockwise" onPress={s.reset} />
          <ListRow title="Delete all games" icon="trash" destructive onPress={confirmClear} last />
        </ListSection>
      </View>
    </ScrollView>
  );
}

function ThemeSwatch({ id, selected, onPress }: { id: BoardThemeId; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  const bt = BoardThemes[id];
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${bt.name} board`}
      onPress={onPress}
      style={styles.swatchWrap}>
      <View style={[styles.swatch, { borderColor: selected ? theme.accent : theme.border }]}>
        <View style={styles.swatchRow}>
          <View style={[styles.swatchCell, { backgroundColor: bt.light }]} />
          <View style={[styles.swatchCell, { backgroundColor: bt.dark }]} />
        </View>
        <View style={styles.swatchRow}>
          <View style={[styles.swatchCell, { backgroundColor: bt.dark }]} />
          <View style={[styles.swatchCell, { backgroundColor: bt.light }]} />
        </View>
        {selected ? (
          <View style={[styles.check, { backgroundColor: theme.accent }]}>
            <Icon name="checkmark" size={10} tint="#fff" />
          </View>
        ) : null}
      </View>
      <AppText variant="caption" color={selected ? 'text' : 'textSecondary'}>
        {bt.name}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.xl },
  padded: { padding: Spacing.md },
  preview: { padding: Spacing.lg, flexDirection: 'row', gap: Spacing.lg, alignItems: 'center' },
  swatches: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  swatchWrap: { alignItems: 'center', gap: 4 },
  swatch: { width: 48, height: 48, borderRadius: Radius.sm, borderWidth: 2, overflow: 'hidden' },
  swatchRow: { flex: 1, flexDirection: 'row' },
  swatchCell: { flex: 1 },
  check: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
