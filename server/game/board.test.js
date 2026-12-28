import { describe, expect, test } from 'vitest';
import {
  BOARD_SIZE,
  BONUS,
  CENTER,
  createBoard,
  getBonus,
  getTile,
  isOnBoard,
} from './board.js';

const allPositions = Array.from({ length: BOARD_SIZE }, (_, row) =>
  Array.from({ length: BOARD_SIZE }, (_, col) => ({ row, col })),
).flat();

const outside = [
  [-1, 0],
  [0, -1],
  [BOARD_SIZE, 0],
  [0, BOARD_SIZE],
  [1.5, 0],
  [0, undefined],
  ['1', 0],
];

describe('createBoard', () => {
  test('creates 15 rows with 15 empty squares each', () => {
    const board = createBoard();

    expect(board).toHaveLength(15);
    for (const row of board) expect(row).toEqual(Array(15).fill(null));
  });

  test('does not share rows, so one square can change on its own', () => {
    const board = createBoard();
    board[0][0] = 'A';

    expect(board[1][0]).toBeNull();
    expect(createBoard()[0][0]).toBeNull();
  });
});

describe('isOnBoard', () => {
  test('accepts all four corners', () => {
    const last = BOARD_SIZE - 1;
    for (const [row, col] of [[0, 0], [0, last], [last, 0], [last, last]]) {
      expect(isOnBoard(row, col)).toBe(true);
    }
  });

  test.each(outside)('rejects row %s, column %s', (row, col) => {
    expect(isOnBoard(row, col)).toBe(false);
  });
});

describe('getTile', () => {
  test('reads row first and column second', () => {
    const board = createBoard();
    board[2][5] = 'Ö';

    expect(getTile(board, 2, 5)).toBe('Ö');
    expect(getTile(board, 5, 2)).toBeNull();
  });

  test.each(outside)('returns null for row %s, column %s', (row, col) => {
    expect(getTile(createBoard(), row, col)).toBeNull();
  });
});

describe('getBonus', () => {
  test('has the planned number of each bonus', () => {
    const counts = {};
    for (const { row, col } of allPositions) {
      const bonus = getBonus(row, col);
      if (bonus) counts[bonus] = (counts[bonus] ?? 0) + 1;
    }

    expect(counts).toEqual({
      [BONUS.DOUBLE_LETTER]: 20,
      [BONUS.TRIPLE_LETTER]: 20,
      [BONUS.DOUBLE_WORD]: 16,
      [BONUS.TRIPLE_WORD]: 8,
    });
  });

  test('is symmetric, so no direction or side has an advantage', () => {
    const last = BOARD_SIZE - 1;
    for (const { row, col } of allPositions) {
      const bonus = getBonus(row, col);
      expect(getBonus(row, last - col)).toBe(bonus);
      expect(getBonus(last - row, col)).toBe(bonus);
      expect(getBonus(col, row)).toBe(bonus);
    }
  });

  test('gives no bonus on the start square in the middle', () => {
    expect(CENTER).toEqual({ row: 7, col: 7 });
    expect(getBonus(CENTER.row, CENTER.col)).toBeNull();
  });

  test.each(outside)('returns null for row %s, column %s', (row, col) => {
    expect(getBonus(row, col)).toBeNull();
  });
});
