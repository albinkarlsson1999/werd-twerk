import { exchange, pass, playTiles, resign } from '../game/game.js';
import { RACK_SIZE } from '../game/rack.js';

const isListOf = (value, isItem) =>
  Array.isArray(value) && value.length <= RACK_SIZE && value.every(isItem);

const isTile = (tile) =>
  Number.isInteger(tile?.row) &&
  Number.isInteger(tile.col) &&
  typeof tile.letter === 'string' &&
  typeof tile.isBlank === 'boolean';

const isString = (value) => typeof value === 'string';

// Each move type checks the shape of the request and then lets the game rules decide.
const MOVES = new Map([
  [
    'play',
    {
      isWellFormed: ({ tiles }) => isListOf(tiles, isTile),
      run: (game, player, { tiles }, isValidWord) => playTiles(game, player, tiles, isValidWord),
    },
  ],
  [
    'exchange',
    {
      isWellFormed: ({ letters }) => isListOf(letters, isString),
      run: (game, player, { letters }) => exchange(game, player, letters),
    },
  ],
  ['pass', { isWellFormed: () => true, run: (game, player) => pass(game, player) }],
  ['resign', { isWellFormed: () => true, run: (game, player) => resign(game, player) }],
]);

// Returns a function that makes the move, or null if the request is malformed.
export function parseMove(body, isValidWord) {
  const move = MOVES.get(body?.type);
  if (!move || !move.isWellFormed(body)) return null;
  return (game, player) => move.run(game, player, body, isValidWord);
}
