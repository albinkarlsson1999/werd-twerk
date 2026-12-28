import { describe, expect, test } from 'vitest';
import { createBoard } from './board.js';
import { PLACEMENT_ERROR, placeTiles, validatePlacement } from './placement.js';

const tile = (row, col, letter = 'A') => ({ row, col, letter, isBlank: false });

// The word KATT, placed horizontally from the start square: columns 7-10 on row 7.
const boardWithWord = () =>
  placeTiles(createBoard(), [
    tile(7, 7, 'K'),
    tile(7, 8, 'A'),
    tile(7, 9, 'T'),
    tile(7, 10, 'T'),
  ]);

const valid = { valid: true };
const invalid = (reason) => ({ valid: false, reason });

describe('first move', () => {
  test.each([
    ['horizontal', [tile(7, 6), tile(7, 7), tile(7, 8)]],
    ['vertical', [tile(6, 7), tile(7, 7)]],
    ['listed in any order', [tile(7, 8), tile(7, 6), tile(7, 7)]],
  ])('accepts a %s word on the start square', (_, tiles) => {
    expect(validatePlacement(createBoard(), tiles)).toEqual(valid);
  });

  test('must cover the start square', () => {
    expect(validatePlacement(createBoard(), [tile(0, 0), tile(0, 1)])).toEqual(
      invalid(PLACEMENT_ERROR.MISSES_CENTER),
    );
  });

  test('needs at least two tiles', () => {
    expect(validatePlacement(createBoard(), [tile(7, 7)])).toEqual(
      invalid(PLACEMENT_ERROR.TOO_FEW_TILES),
    );
  });
});

describe('later moves', () => {
  test.each([
    ['a single tile next to a word', [tile(6, 7)]],
    ['tiles that extend a word', [tile(7, 11), tile(7, 12)]],
    ['tiles on both sides of a word', [tile(7, 6), tile(7, 11)]],
    ['tiles that cross a word', [tile(6, 8), tile(8, 8)]],
    ['tiles parallel to a word', [tile(8, 9), tile(8, 10), tile(8, 11)]],
  ])('accepts %s', (_, tiles) => {
    expect(validatePlacement(boardWithWord(), tiles)).toEqual(valid);
  });

  test('must touch a tile already on the board', () => {
    expect(validatePlacement(boardWithWord(), [tile(0, 0), tile(0, 1)])).toEqual(
      invalid(PLACEMENT_ERROR.NOT_CONNECTED),
    );
  });

  test('touching only diagonally is not enough', () => {
    expect(validatePlacement(boardWithWord(), [tile(6, 6)])).toEqual(
      invalid(PLACEMENT_ERROR.NOT_CONNECTED),
    );
  });

  test('cannot use an occupied square', () => {
    expect(validatePlacement(boardWithWord(), [tile(7, 7)])).toEqual(
      invalid(PLACEMENT_ERROR.SQUARE_OCCUPIED),
    );
  });
});

describe('every move', () => {
  test.each([
    ['no tiles', [], PLACEMENT_ERROR.NO_TILES],
    ['a tile outside the board', [tile(7, 14), tile(7, 15)], PLACEMENT_ERROR.OUTSIDE_BOARD],
    ['two tiles on the same square', [tile(7, 7), tile(7, 7)], PLACEMENT_ERROR.DUPLICATE_SQUARE],
    ['tiles on a diagonal', [tile(7, 7), tile(8, 8)], PLACEMENT_ERROR.NOT_IN_LINE],
    ['tiles in an L shape', [tile(7, 7), tile(7, 8), tile(8, 8)], PLACEMENT_ERROR.NOT_IN_LINE],
    ['a horizontal gap', [tile(7, 7), tile(7, 9)], PLACEMENT_ERROR.HAS_GAP],
    ['a vertical gap', [tile(5, 7), tile(7, 7)], PLACEMENT_ERROR.HAS_GAP],
  ])('rejects %s', (_, tiles, reason) => {
    expect(validatePlacement(createBoard(), tiles)).toEqual(invalid(reason));
  });
});

describe('placeTiles', () => {
  test('puts the tiles on a new board and leaves the original alone', () => {
    const board = createBoard();
    const next = placeTiles(board, [
      { row: 7, col: 7, letter: 'Ö', isBlank: true },
      tile(7, 8, 'L'),
    ]);

    expect(next[7][7]).toEqual({ letter: 'Ö', isBlank: true });
    expect(next[7][8]).toEqual({ letter: 'L', isBlank: false });
    expect(board).toEqual(createBoard());
  });

  test('throws when the placement is invalid', () => {
    expect(() => placeTiles(createBoard(), [tile(0, 0)])).toThrow();
  });
});
