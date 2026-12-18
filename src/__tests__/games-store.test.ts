import { beforeEach, describe, expect, it } from '@jest/globals';
import { resignationOutcome } from '@/core/chess';
import { botStats, latestUnfinished, useGames } from '@/store/games';

beforeEach(() => useGames.getState().clearHistory());

describe('games store', () => {
  it('creates a game and records moves', () => {
    const { createGame, pushMove } = useGames.getState();
    const id = createGame({ mode: 'bot', playerColor: 'w', engineId: 'mock-random' });
    pushMove(id, 'e2e4', 'e4');
    pushMove(id, 'e7e5', 'e5');
    const game = useGames.getState().games[id]!;
    expect(game.moves).toEqual(['e2e4', 'e7e5']);
    expect(game.san).toEqual(['e4', 'e5']);
  });

  it('undoes plies and ignores moves after the game ended', () => {
    const { createGame, pushMove, undoMoves, finishGame } = useGames.getState();
    const id = createGame({ mode: 'local', playerColor: 'w' });
    pushMove(id, 'e2e4', 'e4');
    pushMove(id, 'e7e5', 'e5');
    undoMoves(id, 2);
    expect(useGames.getState().games[id]!.moves).toEqual([]);
    finishGame(id, resignationOutcome('w'));
    pushMove(id, 'e2e4', 'e4');
    expect(useGames.getState().games[id]!.moves).toEqual([]);
  });

  it('computes stats from finished bot games only', () => {
    const { createGame, finishGame } = useGames.getState();
    const win = createGame({ mode: 'bot', playerColor: 'w' });
    finishGame(win, resignationOutcome('b'));
    const loss = createGame({ mode: 'bot', playerColor: 'b' });
    finishGame(loss, resignationOutcome('b'));
    const local = createGame({ mode: 'local', playerColor: 'w' });
    finishGame(local, resignationOutcome('w'));
    createGame({ mode: 'bot', playerColor: 'w' });

    const games = useGames.getState().games;
    expect(botStats(games)).toEqual({ played: 2, wins: 1, draws: 0, losses: 1 });
    expect(latestUnfinished(games)?.outcome).toBeNull();
  });
});
