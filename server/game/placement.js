import { CENTER, getTile, isOnBoard } from './board.js';

export const PLACEMENT_ERROR = {
  NO_TILES: 'NO_TILES',
  OUTSIDE_BOARD: 'OUTSIDE_BOARD',
  DUPLICATE_SQUARE: 'DUPLICATE_SQUARE',
  SQUARE_OCCUPIED: 'SQUARE_OCCUPIED',
  NOT_IN_LINE: 'NOT_IN_LINE',
  HAS_GAP: 'HAS_GAP',
  TOO_FEW_TILES: 'TOO_FEW_TILES',
  MISSES_CENTER: 'MISSES_CENTER',
  NOT_CONNECTED: 'NOT_CONNECTED',
};

const isEmptyBoard = (board) => board.every((row) => row.every((square) => square === null));

const hasNeighbour = (board, { row, col }) =>
  [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ].some(([r, c]) => getTile(board, r, c) !== null);

// Checks every square from the first new tile to the last. Existing tiles may fill the spaces.
function hasGap(board, tiles, squares) {
  const rows = tiles.map(({ row }) => row);
  const cols = tiles.map(({ col }) => col);

  for (let row = Math.min(...rows); row <= Math.max(...rows); row++) {
    for (let col = Math.min(...cols); col <= Math.max(...cols); col++) {
      if (!squares.has(`${row},${col}`) && getTile(board, row, col) === null) return true;
    }
  }
  return false;
}

function findError(board, tiles) {
  if (tiles.length === 0) return PLACEMENT_ERROR.NO_TILES;
  if (!tiles.every(({ row, col }) => isOnBoard(row, col))) return PLACEMENT_ERROR.OUTSIDE_BOARD;

  const squares = new Set(tiles.map(({ row, col }) => `${row},${col}`));
  if (squares.size !== tiles.length) return PLACEMENT_ERROR.DUPLICATE_SQUARE;

  if (tiles.some(({ row, col }) => getTile(board, row, col) !== null)) {
    return PLACEMENT_ERROR.SQUARE_OCCUPIED;
  }

  const sameRow = tiles.every(({ row }) => row === tiles[0].row);
  const sameCol = tiles.every(({ col }) => col === tiles[0].col);
  if (!sameRow && !sameCol) return PLACEMENT_ERROR.NOT_IN_LINE;
  if (hasGap(board, tiles, squares)) return PLACEMENT_ERROR.HAS_GAP;

  if (isEmptyBoard(board)) {
    if (tiles.length < 2) return PLACEMENT_ERROR.TOO_FEW_TILES;
    if (!squares.has(`${CENTER.row},${CENTER.col}`)) return PLACEMENT_ERROR.MISSES_CENTER;
  } else if (!tiles.some((tile) => hasNeighbour(board, tile))) {
    return PLACEMENT_ERROR.NOT_CONNECTED;
  }

  return null;
}

// Only checks where the tiles are placed, not whether they form real words.
export function validatePlacement(board, tiles) {
  const reason = findError(board, tiles);
  return reason ? { valid: false, reason } : { valid: true };
}

// Returns a new board. isBlank is kept because blank tiles score zero whatever letter they show.
export function placeTiles(board, tiles) {
  const result = validatePlacement(board, tiles);
  if (!result.valid) throw new Error(`Invalid placement: ${result.reason}`);

  const next = board.map((row) => [...row]);
  for (const { row, col, letter, isBlank } of tiles) next[row][col] = { letter, isBlank };
  return next;
}
