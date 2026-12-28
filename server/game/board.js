export const BOARD_SIZE = 15;
export const CENTER = { row: 7, col: 7 };

export const BONUS = {
  DOUBLE_LETTER: 'DL',
  TRIPLE_LETTER: 'TL',
  DOUBLE_WORD: 'DW',
  TRIPLE_WORD: 'TW',
};

// d = double letter, t = triple letter, D = double word, T = triple word
const BONUS_LAYOUT = [
  '..T...t.t...T..',
  '.d...D.d.D...d.',
  'T...t.d.d.t...T',
  '...D.......D...',
  '..t....D....t..',
  '.D...t...t...D.',
  't.d...d.d...d.t',
  '.d..D.....D..d.',
  't.d...d.d...d.t',
  '.D...t...t...D.',
  '..t....D....t..',
  '...D.......D...',
  'T...t.d.d.t...T',
  '.d...D.d.D...d.',
  '..T...t.t...T..',
];

const BONUS_BY_SYMBOL = {
  d: BONUS.DOUBLE_LETTER,
  t: BONUS.TRIPLE_LETTER,
  D: BONUS.DOUBLE_WORD,
  T: BONUS.TRIPLE_WORD,
};

const isValidIndex = (index) =>
  Number.isInteger(index) && index >= 0 && index < BOARD_SIZE;

export function isOnBoard(row, col) {
  return isValidIndex(row) && isValidIndex(col);
}

// An empty square is null.
export function createBoard() {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
}

// Squares outside the board count as empty, so callers can look at neighbours freely.
export function getTile(board, row, col) {
  return isOnBoard(row, col) ? board[row][col] : null;
}

export function getBonus(row, col) {
  if (!isOnBoard(row, col)) return null;
  return BONUS_BY_SYMBOL[BONUS_LAYOUT[row][col]] ?? null;
}
