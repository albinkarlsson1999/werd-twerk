import { BONUS, getBonus } from './board.js';
import { RACK_SIZE } from './rack.js';
import { TILES } from './tileBag.js';
import { findWords } from './words.js';

export const ALL_TILES_BONUS = 40;

const LETTER_MULTIPLIER = { [BONUS.DOUBLE_LETTER]: 2, [BONUS.TRIPLE_LETTER]: 3 };
const WORD_MULTIPLIER = { [BONUS.DOUBLE_WORD]: 2, [BONUS.TRIPLE_WORD]: 3 };

function scoreWord(squares) {
  let sum = 0;
  let wordMultiplier = 1;

  for (const { row, col, letter, isBlank, isNew } of squares) {
    // A bonus square only counts in the move that covers it.
    const bonus = isNew ? getBonus(row, col) : null;
    const points = isBlank ? 0 : TILES[letter].points;

    sum += points * (LETTER_MULTIPLIER[bonus] ?? 1);
    wordMultiplier *= WORD_MULTIPLIER[bonus] ?? 1;
  }
  return sum * wordMultiplier;
}

export function scoreMove(board, tiles) {
  const words = findWords(board, tiles).map(({ word, squares }) => ({
    word,
    points: scoreWord(squares),
  }));
  const bonus = tiles.length === RACK_SIZE ? ALL_TILES_BONUS : 0;
  const total = words.reduce((sum, { points }) => sum + points, bonus);

  return { words, bonus, total };
}
