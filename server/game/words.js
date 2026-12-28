import { getTile } from './board.js';
import { placeTiles } from './placement.js';

const HORIZONTAL = { rowStep: 0, colStep: 1 };
const VERTICAL = { rowStep: 1, colStep: 0 };

// Backs up to the start of the word, then reads forward until the next empty square.
function readWord(board, start, { rowStep, colStep }, newSquares) {
  let { row, col } = start;
  while (getTile(board, row - rowStep, col - colStep)) {
    row -= rowStep;
    col -= colStep;
  }

  const squares = [];
  for (let tile = getTile(board, row, col); tile; tile = getTile(board, row, col)) {
    squares.push({ row, col, ...tile, isNew: newSquares.has(`${row},${col}`) });
    row += rowStep;
    col += colStep;
  }
  return squares;
}

// Returns every word of at least two letters that the new tiles form or extend.
export function findWords(board, tiles) {
  const nextBoard = placeTiles(board, tiles);
  const newSquares = new Set(tiles.map(({ row, col }) => `${row},${col}`));
  const words = new Map();

  for (const direction of [HORIZONTAL, VERTICAL]) {
    for (const tile of tiles) {
      const squares = readWord(nextBoard, tile, direction, newSquares);
      if (squares.length < 2) continue;

      // Several new tiles can be part of the same word, so the start square and direction identify it.
      const key = `${squares[0].row},${squares[0].col},${direction.rowStep}`;
      words.set(key, { word: squares.map(({ letter }) => letter).join(''), squares });
    }
  }
  return [...words.values()];
}
