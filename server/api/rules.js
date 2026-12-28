import { BOARD_SIZE, getBonus } from '../game/board.js';
import { RACK_SIZE } from '../game/rack.js';
import { BLANK, TILES } from '../game/tileBag.js';

const indexes = Array.from({ length: BOARD_SIZE }, (_, index) => index);

// What the client needs to draw the board and the tiles, so the rules only exist on the server.
export const rules = {
  bonuses: indexes.map((row) => indexes.map((col) => getBonus(row, col))),
  points: Object.fromEntries(Object.entries(TILES).map(([letter, { points }]) => [letter, points])),
  rackSize: RACK_SIZE,
  blank: BLANK,
};
