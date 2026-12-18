import { StyleSheet, View } from 'react-native';

import { ComingSoonCard } from '@/features/play/coming-soon-card';
import { Card } from '@/ui/card';
import { Icon } from '@/ui/icon';
import { Screen } from '@/ui/screen';
import { AppText } from '@/ui/text';
import { Spacing } from '@/theme';

export default function LearnScreen() {
  return (
    <Screen title="Learn" subtitle="Lessons, openings and training.">
      <Card style={styles.note}>
        <Icon name="hammer" size={20} color="accent" />
        <AppText variant="subhead" color="textSecondary" style={styles.noteText}>
          This section is being built. Everything below is planned and will appear in upcoming updates.
        </AppText>
      </Card>
      <View style={styles.list}>
        <ComingSoonCard
          icon="book"
          title="Chess basics"
          description="How the pieces move, special moves and checkmate patterns."
        />
        <ComingSoonCard
          icon="arrow.triangle.branch"
          title="Opening explorer"
          description="Study main lines and practice them on the board."
        />
        <ComingSoonCard
          icon="puzzlepiece"
          title="Puzzles"
          description="Tactics training with solutions you can check."
        />
        <ComingSoonCard
          icon="magnifyingglass"
          title="Game review"
          description="Move-by-move analysis of your games with a real engine."
        />
        <ComingSoonCard icon="person.badge.shield.checkmark" title="Coaches" description="Guided training plans." />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  noteText: { flex: 1 },
  list: { gap: Spacing.md },
});
