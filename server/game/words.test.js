import { describe, expect, test } from 'vitest';
import { createBoard } from './board.js';
import { placeTiles } from './placement.js';
import { findWords } from './words.js';

const tile = (row, col, letter) => ({ row, col, letter, isBlank: false });
const katt = [tile(7, 7, 'K'), tile(7, 8, 'A'), tile(7, 9, 'T'), tile(7, 10, 'T')];
const boardWithWord = () => placeTiles(createBoard(), katt);

const wordsFrom = (board, tiles) =>
  findWords(board, tiles)
    .map(({ word }) => word)
    .sort();

describe('findWords', () => {
  test('finds a horizontal word once', () => {
    expect(wordsFrom(createBoard(), katt)).toEqual(['KATT']);
  });

  test('reads a vertical word from top to bottom, whatever order the tiles come in', () => {
    expect(wordsFrom(createBoard(), [tile(8, 7, 'S'), tile(7, 7, 'O')])).toEqual(['OS']);
  });

  test('includes tiles already on the board', () => {
    expect(wordsFrom(boardWithWord(), [tile(7, 11, 'E'), tile(7, 12, 'R')])).toEqual(['KATTER']);
  });

  test('finds a word that crosses an existing word', () => {
    expect(wordsFrom(boardWithWord(), [tile(6, 8, 'S'), tile(8, 8, 'L')])).toEqual(['SAL']);
  });

  test('finds every word formed by a parallel move', () => {
    expect(wordsFrom(boardWithWord(), [tile(8, 7, 'O'), tile(8, 8, 'S')])).toEqual([
      'AS',
      'KO',
      'OS',
    ]);
  });

  test('finds two words when a single tile completes both directions', () => {
    const board = placeTiles(boardWithWord(), [tile(8, 7, 'O'), tile(9, 7, 'N')]);

    expect(wordsFrom(board, [tile(8, 8, 'S')])).toEqual(['AS', 'OS']);
  });

  test('marks which squares are new', () => {
    const [{ squares }] = findWords(boardWithWord(), [tile(7, 11, 'S')]);

    expect(squares.map(({ isNew }) => isNew)).toEqual([false, false, false, false, true]);
  });

  test('does not change the board', () => {
    const board = createBoard();
    findWords(board, katt);

    expect(board).toEqual(createBoard());
  });
});
