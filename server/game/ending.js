import { TILES } from './tileBag.js';

export const MAX_CONSECUTIVE_PASSES = 3;

export const END_REASON = {
  OUT_OF_TILES: 'OUT_OF_TILES',
  PASSES: 'PASSES',
  RESIGNED: 'RESIGNED',
};

const rackPoints = (rack) => rack.reduce((sum, tile) => sum + TILES[tile].points, 0);

// The index of the player with the highest score, or null for a draw.
function findWinner([first, second]) {
  if (first.score === second.score) return null;
  return first.score > second.score ? 0 : 1;
}

// Each player loses the points left on their rack. If a player used all their tiles,
// that player also gets the points left on the opponent's rack.
function finishWithFinalScores(game, endReason) {
  const left = game.players.map(({ rack }) => rackPoints(rack));
  const players = game.players.map((player, index) => {
    const gained = player.rack.length === 0 ? left[1 - index] : 0;
    return { ...player, score: player.score - left[index] + gained };
  });
  return { ...game, players, status: 'finished', endReason, winner: findWinner(players) };
}

// Call after every move. Returns the game unchanged if it is not over.
export function finishIfOver(game) {
  if (game.bag.length === 0 && game.players.some(({ rack }) => rack.length === 0)) {
    return finishWithFinalScores(game, END_REASON.OUT_OF_TILES);
  }
  if (game.consecutivePasses >= MAX_CONSECUTIVE_PASSES) {
    return finishWithFinalScores(game, END_REASON.PASSES);
  }
  return game;
}

export function finishByResignation(game, player) {
  return { ...game, status: 'finished', endReason: END_REASON.RESIGNED, winner: 1 - player };
}
