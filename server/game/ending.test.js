import { describe, expect, test } from 'vitest';
import { BOARD_SIZE } from './board.js';
import { END_REASON, MAX_CONSECUTIVE_PASSES } from './ending.js';
import { MOVE_ERROR, createGame, pass, playTiles, resign } from './game.js';
import { BLANK } from './tileBag.js';

const tile = (row, col, letter, isBlank = false) => ({ row, col, letter, isBlank });
const anyWord = () => true;

const gameWith = ({ racks, scores = [0, 0], ...changes }) => ({
  ...createGame(),
  currentPlayer: 0,
  players: racks.map((rack, index) => ({ rack: [...rack], score: scores[index] })),
  ...changes,
});

test('a new game has no winner or end reason', () => {
  expect(createGame()).toMatchObject({ status: 'active', winner: null, endReason: null });
});

describe('when a player uses their last tile', () => {
  const osTiles = [tile(7, 7, 'O'), tile(7, 8, 'S')];

  test('the game ends and the opponent pays for the tiles they have left', () => {
    // OS = 2 + 1 = 3. The opponent has K3 + A1 + blank 0 = 4 left.
    const game = gameWith({ racks: ['OS', 'KA_'], scores: [10, 20], bag: [] });
    const { game: next } = playTiles(game, 0, osTiles, anyWord);

    expect(next).toMatchObject({ status: 'finished', endReason: END_REASON.OUT_OF_TILES });
    expect(next.players.map(({ score }) => score)).toEqual([10 + 3 + 4, 20 - 4]);
    expect(next.winner).toBe(0);
  });

  test('the player who finishes does not automatically win', () => {
    const game = gameWith({ racks: ['OS', 'A'], scores: [0, 100], bag: [] });

    expect(playTiles(game, 0, osTiles, anyWord).game.winner).toBe(1);
  });

  test('the game goes on while there are tiles in the bag', () => {
    const game = gameWith({ racks: ['OS', 'KA'], bag: ['E'] });
    const { game: next } = playTiles(game, 0, osTiles, anyWord);

    expect(next.status).toBe('active');
    expect(next.players[0].rack).toEqual(['E']);
  });
});

describe('when the players keep passing', () => {
  test('the game ends after three passes in a row and both pay for their tiles', () => {
    expect(MAX_CONSECUTIVE_PASSES).toBe(3);
    let game = gameWith({ racks: ['KA', 'O'], scores: [10, 10] });
    game = pass(game, 0).game;
    game = pass(game, 1).game;
    expect(game.status).toBe('active');
    game = pass(game, 0).game;

    expect(game).toMatchObject({ status: 'finished', endReason: END_REASON.PASSES, winner: 1 });
    expect(game.players.map(({ score }) => score)).toEqual([10 - 4, 10 - 2]);
  });

  test('equal scores are a draw, without a winner', () => {
    const game = gameWith({ racks: ['A', 'E'], scores: [5, 5], consecutivePasses: 2 });

    expect(pass(game, 0).game).toMatchObject({ status: 'finished', winner: null });
  });
});

describe('resign', () => {
  test('the opponent wins and the scores stay the same', () => {
    const { game } = resign(gameWith({ racks: ['K', 'A'], scores: [50, 10] }), 0);

    expect(game).toMatchObject({ status: 'finished', endReason: END_REASON.RESIGNED, winner: 1 });
    expect(game.players.map(({ score }) => score)).toEqual([50, 10]);
  });

  test('is allowed on the opponent\'s turn, but not after the game has ended', () => {
    const { ok, game } = resign(gameWith({ racks: ['K', 'A'] }), 1);

    expect(ok).toBe(true);
    expect(game.winner).toBe(0);
    expect(resign(game, 0)).toEqual({ ok: false, reason: MOVE_ERROR.GAME_OVER });
  });
});

describe('a whole game', () => {
  const countAllTiles = ({ bag, players, board }) =>
    bag.length +
    players.reduce((sum, { rack }) => sum + rack.length, 0) +
    board.flat().filter(Boolean).length;

  const toTile = (row, col, letter) =>
    letter === BLANK ? tile(row, col, 'E', true) : tile(row, col, letter);

  // Plays the first legal move it finds, with every word accepted.
  function playAnyMove(game) {
    const player = game.currentPlayer;
    const { rack } = game.players[player];
    if (!game.board[7][7]) {
      const tiles = [toTile(7, 7, rack[0]), toTile(7, 8, rack[1])];
      return playTiles(game, player, tiles, anyWord);
    }
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const result = playTiles(game, player, [toTile(row, col, rack[0])], anyWord);
        if (result.ok) return result;
      }
    }
    throw new Error('No legal move found');
  }

  test('can be played to the end without losing or creating tiles', () => {
    for (let round = 0; round < 5; round++) {
      let game = createGame();
      for (let turn = 0; turn < 100 && game.status === 'active'; turn++) {
        game = playAnyMove(game).game;
        expect(countAllTiles(game)).toBe(100);
      }

      expect(game).toMatchObject({ status: 'finished', endReason: END_REASON.OUT_OF_TILES });
      expect(game.bag).toEqual([]);
    }
  });
});
