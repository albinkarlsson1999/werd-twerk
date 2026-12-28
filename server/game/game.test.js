import { describe, expect, test } from 'vitest';
import { MOVE_ERROR, createGame, exchange, pass, playTiles, previewTiles } from './game.js';
import { PLACEMENT_ERROR } from './placement.js';

const tile = (row, col, letter, isBlank = false) => ({ row, col, letter, isBlank });
const anyWord = () => true;

// A new game where player 0 starts and both racks are known.
const gameWithRacks = (first, second = 'EEEEEEE') => {
  const game = createGame(() => 0);
  return {
    ...game,
    currentPlayer: 0,
    players: [
      { rack: [...first], score: 0 },
      { rack: [...second], score: 0 },
    ],
  };
};

const katt = [tile(7, 7, 'K'), tile(7, 8, 'A'), tile(7, 9, 'T'), tile(7, 10, 'T')];

describe('createGame', () => {
  test('gives both players seven tiles and leaves 86 in the bag', () => {
    const game = createGame();

    expect(game.players.map(({ rack }) => rack.length)).toEqual([7, 7]);
    expect(game.players.map(({ score }) => score)).toEqual([0, 0]);
    expect(game.bag).toHaveLength(86);
    expect(game.status).toBe('active');
  });

  test('lets chance decide who starts', () => {
    expect(createGame(() => 0).currentPlayer).toBe(0);
    expect(createGame((max) => max - 1).currentPlayer).toBe(1);
  });
});

describe('previewTiles', () => {
  test('gives the same points as playing the tiles', () => {
    const game = gameWithRacks('KATTXYZ');
    const played = playTiles(game, 0, katt, anyWord);

    expect(previewTiles(game, 0, katt)).toEqual({ ok: true, move: played.move });
  });

  test('works on the opponent\'s turn, so the next word can be planned', () => {
    const game = { ...gameWithRacks('KATTXYZ'), currentPlayer: 1 };

    expect(previewTiles(game, 0, katt).move.total).toBe(12);
  });

  test('counts a blank tile as zero', () => {
    const tiles = [tile(7, 7, 'K', true), ...katt.slice(1)];

    // Without the 3 points for K, and with the same bonus squares.
    expect(previewTiles(gameWithRacks('_ATTXYZ'), 0, tiles).move.total).toBeLessThan(12);
  });

  test.each([
    ['tiles with a gap', 'KATTXYZ', [katt[0], katt[2]], PLACEMENT_ERROR.HAS_GAP],
    ['tiles the player does not have', 'KATXXYZ', katt, MOVE_ERROR.TILES_NOT_IN_RACK],
    ['a letter that does not exist', 'KATTXYZ', [tile(7, 7, '?')], MOVE_ERROR.INVALID_LETTER],
  ])('gives no points for %s', (_, rack, tiles, reason) => {
    expect(previewTiles(gameWithRacks(rack), 0, tiles)).toEqual({ ok: false, reason });
  });

  test('gives no points when the game is over', () => {
    const game = { ...gameWithRacks('KATTXYZ'), status: 'finished' };

    expect(previewTiles(game, 0, katt).reason).toBe(MOVE_ERROR.GAME_OVER);
  });
});

describe('playTiles', () => {
  test('places the word, adds points, refills the rack and changes turn', () => {
    const game = gameWithRacks('KATTXYZ');
    const { ok, game: next, move } = playTiles(game, 0, katt, anyWord);

    expect(ok).toBe(true);
    expect(move.total).toBe(12);
    expect(next.board[7][7]).toEqual({ letter: 'K', isBlank: false });
    expect(next.players[0].score).toBe(12);
    expect(next.players[0].rack).toEqual(['X', 'Y', 'Z', ...game.bag.slice(0, 4)]);
    expect(next.bag).toEqual(game.bag.slice(4));
    expect(next.currentPlayer).toBe(1);
  });

  test('does not change the game it was given', () => {
    const game = gameWithRacks('KATTXYZ');
    const before = structuredClone(game);
    playTiles(game, 0, katt, anyWord);

    expect(game).toEqual(before);
  });

  test('uses a blank tile from the rack for a blank letter', () => {
    const tiles = [tile(7, 7, 'K', true), ...katt.slice(1)];

    expect(playTiles(gameWithRacks('_ATTXYZ'), 0, tiles, anyWord).ok).toBe(true);
    expect(playTiles(gameWithRacks('KATTXYZ'), 0, tiles, anyWord).reason).toBe(
      MOVE_ERROR.TILES_NOT_IN_RACK,
    );
  });

  test('rejects words that are not in the dictionary and lists them', () => {
    const result = playTiles(gameWithRacks('KATTXYZ'), 0, katt, (word) => word !== 'KATT');

    expect(result).toEqual({ ok: false, reason: MOVE_ERROR.INVALID_WORDS, words: ['KATT'] });
  });

  test('rejects tiles the player does not have', () => {
    expect(playTiles(gameWithRacks('KATXXYZ'), 0, katt, anyWord).reason).toBe(
      MOVE_ERROR.TILES_NOT_IN_RACK,
    );
  });

  test.each(['_', 'KA', 'k', '', undefined, 'toString'])('rejects %s as a letter', (letter) => {
    const tiles = [tile(7, 7, letter, true), tile(7, 8, 'A')];

    expect(playTiles(gameWithRacks('_ATTXYZ'), 0, tiles, anyWord).reason).toBe(
      MOVE_ERROR.INVALID_LETTER,
    );
  });

  test('passes on the reason when the placement is invalid', () => {
    const tiles = [tile(0, 0, 'K'), tile(0, 1, 'A')];

    expect(playTiles(gameWithRacks('KATTXYZ'), 0, tiles, anyWord).reason).toBe(
      PLACEMENT_ERROR.MISSES_CENTER,
    );
  });
});

describe('exchange', () => {
  test('swaps the chosen tiles, keeps the score and changes turn', () => {
    const game = gameWithRacks('KATTXYZ');
    const { ok, game: next } = exchange(game, 0, ['X', 'Y']);

    expect(ok).toBe(true);
    expect(next.players[0].rack).toEqual(['K', 'A', 'T', 'T', 'Z', ...game.bag.slice(0, 2)]);
    expect(next.players[0].score).toBe(0);
    expect(next.bag).toHaveLength(game.bag.length);
    expect(next.currentPlayer).toBe(1);
  });

  test('needs at least seven tiles in the bag', () => {
    const game = gameWithRacks('KATTXYZ');

    expect(exchange({ ...game, bag: Array(6).fill('A') }, 0, ['X']).reason).toBe(
      MOVE_ERROR.BAG_TOO_SMALL,
    );
    expect(exchange({ ...game, bag: Array(7).fill('A') }, 0, ['X']).ok).toBe(true);
  });

  test('rejects an empty exchange and tiles the player does not have', () => {
    expect(exchange(gameWithRacks('KATTXYZ'), 0, []).reason).toBe(PLACEMENT_ERROR.NO_TILES);
    expect(exchange(gameWithRacks('KATTXYZ'), 0, ['B']).reason).toBe(
      MOVE_ERROR.TILES_NOT_IN_RACK,
    );
  });
});

describe('turns', () => {
  test('passing changes turn and nothing else about the players', () => {
    const game = gameWithRacks('KATTXYZ');
    const { game: next } = pass(game, 0);

    expect(next.currentPlayer).toBe(1);
    expect(next.players).toEqual(game.players);
    expect(next.consecutivePasses).toBe(1);
  });

  test('a word or an exchange resets the pass counter', () => {
    const game = { ...gameWithRacks('KATTXYZ'), consecutivePasses: 2 };

    expect(playTiles(game, 0, katt, anyWord).game.consecutivePasses).toBe(0);
    expect(exchange(game, 0, ['X']).game.consecutivePasses).toBe(0);
  });

  test.each([
    ['playTiles', (game, player) => playTiles(game, player, katt, anyWord)],
    ['exchange', (game, player) => exchange(game, player, ['K'])],
    ['pass', (game, player) => pass(game, player)],
  ])('%s is only allowed on your own turn in an active game', (_, makeMove) => {
    const game = gameWithRacks('KATTXYZ', 'KATTXYZ');

    expect(makeMove(game, 1).reason).toBe(MOVE_ERROR.NOT_YOUR_TURN);
    expect(makeMove({ ...game, status: 'finished' }, 0).reason).toBe(MOVE_ERROR.GAME_OVER);
  });
});
