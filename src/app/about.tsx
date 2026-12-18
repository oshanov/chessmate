import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { STOCKFISH_INFO } from '@/core/engine';
import { PIECE_SETS } from '@/ui/board';
import { ListRow, ListSection } from '@/ui/list';
import { AppText } from '@/ui/text';
import { MaxContentWidth, Spacing, useTheme } from '@/theme';
import { openLink } from '@/lib/open-link';

const SOURCE_URL = 'https://github.com/oshanov/chessmate';
/** The website serves the exact licence file shipped with the engine; elsewhere link to the FSF copy. */
const GPL_URL = Platform.OS === 'web' ? '/engine/COPYING.txt' : 'https://www.gnu.org/licenses/gpl-3.0.html';

export default function AboutScreen() {
  const theme = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}>
      <View style={styles.inner}>
        <View style={styles.intro}>
          <AppText variant="title2">ChessMate</AppText>
          <AppText color="textSecondary">
            Free software under the GNU General Public License v3. You may use, study, share and change it; anyone who
            shares a changed version must share its source code too.
          </AppText>
        </View>

        <ListSection title="ChessMate">
          <ListRow
            title="Source code"
            subtitle={SOURCE_URL}
            icon="doc.text"
            onPress={() => openLink(SOURCE_URL)}
            last
          />
        </ListSection>

        <ListSection
          title="Chess engine"
          footer={`The bots, hints and evaluation use ${STOCKFISH_INFO.name} compiled to WebAssembly (stockfish.js, lite single-threaded build). It runs in your browser; positions are never sent to a server. Stockfish is licensed under the GPL v3.`}>
          <ListRow
            title="Stockfish"
            subtitle="The Stockfish developers"
            icon="cpu"
            onPress={() => openLink('https://github.com/official-stockfish/Stockfish')}
          />
          <ListRow
            title="stockfish.js (WebAssembly build)"
            subtitle="Nathan Rugg and contributors"
            icon="cpu"
            onPress={() => openLink('https://github.com/nmrugg/stockfish.js')}
          />
          <ListRow title="GPL v3 licence text" icon="doc.text" onPress={() => openLink(GPL_URL)} last />
        </ListSection>

        <ListSection title="Piece sets">
          {PIECE_SETS.map((set, i) => (
            <ListRow
              key={set.id}
              title={set.name}
              subtitle={`${set.author} · ${set.license.name}`}
              icon="checkerboard.rectangle"
              onPress={() => openLink(set.source)}
              last={i === PIECE_SETS.length - 1}
            />
          ))}
        </ListSection>

        <ListSection
          title="Other components"
          footer="Opening names and the bots' opening book come from the Lichess opening list, dedicated to the public domain (CC0).">
          <ListRow
            title="Lichess opening list"
            subtitle="lichess.org contributors · CC0"
            icon="book"
            onPress={() => openLink('https://github.com/lichess-org/chess-openings')}
          />
          <ListRow
            title="chess.js"
            subtitle="Jeff Hlywa · BSD 2-Clause"
            icon="checkerboard.rectangle"
            onPress={() => openLink('https://github.com/jhlywa/chess.js')}
            last
          />
        </ListSection>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.xl },
  intro: { gap: Spacing.sm },
});
