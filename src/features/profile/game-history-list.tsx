import { router } from 'expo-router';

import { getEngineInfo } from '@/core/engine';
import { formatReason, formatRelativeDate, outcomeTitle } from '@/lib/format';
import type { SavedGame } from '@/store/games';
import { ListRow } from '@/ui/list';

export function describeGame(game: SavedGame) {
  const opponent = game.mode === 'bot' ? `vs ${getEngineInfo(game.engineId).name}` : 'Pass & Play';
  const moves = Math.ceil(game.moves.length / 2);
  const status = game.outcome
    ? `${outcomeTitle(game.outcome, game.mode === 'bot' ? game.playerColor : null)} · ${formatReason(game.outcome.reason)}`
    : 'In progress';
  return {
    title: opponent,
    subtitle: `${status} · ${moves} ${moves === 1 ? 'move' : 'moves'} · ${formatRelativeDate(game.updatedAt)}`,
  };
}

export function GameHistoryRows({ games }: { games: SavedGame[] }) {
  return games.map((game, i) => {
    const { title, subtitle } = describeGame(game);
    return (
      <ListRow
        key={game.id}
        title={title}
        subtitle={subtitle}
        icon={game.mode === 'bot' ? 'cpu' : 'person.2'}
        iconColor={game.outcome ? 'textSecondary' : 'accent'}
        chevron
        last={i === games.length - 1}
        onPress={() => router.push({ pathname: '/game/[id]', params: { id: game.id } })}
      />
    );
  });
}
