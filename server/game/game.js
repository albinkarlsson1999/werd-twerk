import { createBoard } from './board.js';
import { finishByResignation, finishIfOver } from './ending.js';
import { PLACEMENT_ERROR, placeTiles, validatePlacement } from './placement.js';
import { RACK_SIZE, removeFromRack } from './rack.js';
import { scoreMove } from './scoring.js';
import { BLANK, TILES, createTileBag, drawTiles, exchangeTiles, secureRandom } from './tileBag.js';

export const MOVE_ERROR = {
  GAME_OVER: 'GAME_OVER',
  NOT_YOUR_TURN: 'NOT_YOUR_TURN',
  INVALID_LETTER: 'INVALID_LETTER',
  TILES_NOT_IN_RACK: 'TILES_NOT_IN_RACK',
  INVALID_WORDS: 'INVALID_WORDS',
  BAG_TOO_SMALL: 'BAG_TOO_SMALL',
};

const fail = (reason, details = {}) => ({ ok: false, reason, ...details });

export function createGame(random = secureRandom) {
  const first = drawTiles(createTileBag(random), RACK_SIZE);
  const second = drawTiles(first.remaining, RACK_SIZE);

  return {
    board: createBoard(),
    bag: second.remaining,
    players: [
      { rack: first.drawn, score: 0 },
      { rack: second.drawn, score: 0 },
    ],
    currentPlayer: random(2),
    consecutivePasses: 0,
    status: 'active',
    winner: null,
    endReason: null,
  };
}

function findTurnError(game, player) {
  if (game.status !== 'active') return MOVE_ERROR.GAME_OVER;
  if (game.currentPlayer !== player) return MOVE_ERROR.NOT_YOUR_TURN;
  return null;
}

const updatePlayer = (players, index, changes) =>
  players.map((player, i) => (i === index ? { ...player, ...changes } : player));

const nextTurn = (game, changes) => ({
  ...game,
  consecutivePasses: 0,
  ...changes,
  currentPlayer: 1 - game.currentPlayer,
});

const isLetter = (letter) => letter !== BLANK && Object.hasOwn(TILES, letter);

// Checks everything about the tiles except the words they form.
function checkTiles(game, player, tiles) {
  if (!tiles.every(({ letter }) => isLetter(letter))) return { reason: MOVE_ERROR.INVALID_LETTER };

  const remainingRack = removeFromRack(
    game.players[player].rack,
    tiles.map(({ letter, isBlank }) => (isBlank ? BLANK : letter)),
  );
  if (!remainingRack) return { reason: MOVE_ERROR.TILES_NOT_IN_RACK };

  const placement = validatePlacement(game.board, tiles);
  return placement.valid ? { remainingRack } : { reason: placement.reason };
}

// What the tiles would give, without playing them. Works on the opponent's turn too, and does not
// tell whether the words are valid.
export function previewTiles(game, player, tiles) {
  if (game.status !== 'active') return fail(MOVE_ERROR.GAME_OVER);

  const { reason } = checkTiles(game, player, tiles);
  return reason ? fail(reason) : { ok: true, move: scoreMove(game.board, tiles) };
}

// isValidWord is passed in, so the rules do not depend on a particular dictionary.
export function playTiles(game, player, tiles, isValidWord) {
  const turnError = findTurnError(game, player);
  if (turnError) return fail(turnError);

  const { reason, remainingRack } = checkTiles(game, player, tiles);
  if (reason) return fail(reason);

  const move = scoreMove(game.board, tiles);
  const invalidWords = move.words.map(({ word }) => word).filter((word) => !isValidWord(word));
  if (invalidWords.length > 0) return fail(MOVE_ERROR.INVALID_WORDS, { words: invalidWords });

  const { drawn, remaining } = drawTiles(game.bag, tiles.length);
  const nextGame = nextTurn(game, {
    board: placeTiles(game.board, tiles),
    bag: remaining,
    players: updatePlayer(game.players, player, {
      rack: [...remainingRack, ...drawn],
      score: game.players[player].score + move.total,
    }),
  });
  return { ok: true, game: finishIfOver(nextGame), move };
}

export function exchange(game, player, letters, random = secureRandom) {
  const turnError = findTurnError(game, player);
  if (turnError) return fail(turnError);
  if (letters.length === 0) return fail(PLACEMENT_ERROR.NO_TILES);
  if (game.bag.length < RACK_SIZE) return fail(MOVE_ERROR.BAG_TOO_SMALL);

  const remainingRack = removeFromRack(game.players[player].rack, letters);
  if (!remainingRack) return fail(MOVE_ERROR.TILES_NOT_IN_RACK);

  const { drawn, remaining } = exchangeTiles(game.bag, letters, random);
  const nextGame = nextTurn(game, {
    bag: remaining,
    players: updatePlayer(game.players, player, { rack: [...remainingRack, ...drawn] }),
  });
  return { ok: true, game: nextGame };
}

export function pass(game, player) {
  const turnError = findTurnError(game, player);
  if (turnError) return fail(turnError);

  const nextGame = nextTurn(game, { consecutivePasses: game.consecutivePasses + 1 });
  return { ok: true, game: finishIfOver(nextGame) };
}

// Unlike other moves, a player may resign on the opponent's turn too.
export function resign(game, player) {
  if (game.status !== 'active') return fail(MOVE_ERROR.GAME_OVER);

  return { ok: true, game: finishByResignation(game, player) };
}
