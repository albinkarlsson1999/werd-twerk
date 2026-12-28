import { describe, expect, test } from 'vitest';
import { createBoard } from './board.js';
import { placeTiles } from './placement.js';
import { ALL_TILES_BONUS, scoreMove } from './scoring.js';

const tile = (row, col, letter, isBlank = false) => ({ row, col, letter, isBlank });
const katt = [tile(7, 7, 'K'), tile(7, 8, 'A'), tile(7, 9, 'T'), tile(7, 10, 'T')];
const boardWithWord = () => placeTiles(createBoard(), katt);
const row7 = (letters, startCol) =>
  [...letters].map((letter, index) => tile(7, startCol + index, letter));

describe('scoreMove', () => {
  test('doubles the word on a double word square', () => {
    // K3 + A1 + T1 + T1 = 6, with double word on (7, 10)
    expect(scoreMove(createBoard(), katt)).toEqual({
      words: [{ word: 'KATT', points: 12 }],
      bonus: 0,
      total: 12,
    });
  });

  test('gives zero points for a blank tile', () => {
    const tiles = [tile(7, 7, 'K', true), ...katt.slice(1)];

    expect(scoreMove(createBoard(), tiles).total).toBe(6);
  });

  test('does not reuse bonus squares from earlier moves', () => {
    // The double word on (7, 10) is already used: 3 + 1 + 1 + 1 + 1
    expect(scoreMove(boardWithWord(), [tile(7, 11, 'S')]).total).toBe(7);
  });

  test('doubles single letters on double letter squares', () => {
    // S1 x 2 + A1 + L1 x 2
    expect(scoreMove(boardWithWord(), [tile(6, 8, 'S'), tile(8, 8, 'L')]).total).toBe(5);
  });

  test('triples a single letter on a triple letter square', () => {
    // T1 + E1 + R1 x 3
    expect(scoreMove(boardWithWord(), [tile(8, 9, 'E'), tile(9, 9, 'R')]).total).toBe(5);
  });

  test('triples the word on a triple word square', () => {
    const board = createBoard();
    board[0][3] = { letter: 'A', isBlank: false };

    // (B4 + A1) x 3
    expect(scoreMove(board, [tile(0, 2, 'B')]).total).toBe(15);
  });

  test('counts every word and uses a letter bonus in both directions', () => {
    // KO = 3 + 2, AS = 1 + 1 x 2, OS = 2 + 1 x 2
    const { words, total } = scoreMove(boardWithWord(), [tile(8, 7, 'O'), tile(8, 8, 'S')]);

    expect(words).toHaveLength(3);
    expect(words).toEqual(
      expect.arrayContaining([
        { word: 'KO', points: 5 },
        { word: 'AS', points: 3 },
        { word: 'OS', points: 4 },
      ]),
    );
    expect(total).toBe(12);
  });

  test('applies letter bonuses before word bonuses', () => {
    // Double letter on (7, 1) and double word on (7, 4): (1 x 2 + 6) x 2
    expect(scoreMove(createBoard(), row7('AAAAAAA', 1)).words[0].points).toBe(16);
  });

  test('multiplies word bonuses and adds the bonus for all seven tiles last', () => {
    // Double word on both (7, 4) and (7, 10): 7 x 2 x 2 + 40
    expect(ALL_TILES_BONUS).toBe(40);
    expect(scoreMove(createBoard(), row7('AAAAAAA', 4))).toEqual({
      words: [{ word: 'AAAAAAA', points: 28 }],
      bonus: 40,
      total: 68,
    });
  });

  test('gives no extra bonus for six tiles', () => {
    expect(scoreMove(createBoard(), row7('AAAAAA', 4)).bonus).toBe(0);
  });
});
