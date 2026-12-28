function getResult({ status, winner }, player) {
  if (status !== 'finished') return null;
  if (winner === null) return 'draw';
  return winner === player ? 'won' : 'lost';
}

// What one player is allowed to see. The opponent's rack and the bag are only shown as counts.
export function createGameView({ game, player, opponentJoined }) {
  const you = game.players[player];
  const opponent = game.players[1 - player];

  return {
    status: game.status,
    yourTurn: game.status === 'active' && game.currentPlayer === player,
    board: game.board,
    bagCount: game.bag.length,
    you: { score: you.score, rack: you.rack },
    opponent: { score: opponent.score, tileCount: opponent.rack.length, joined: opponentJoined },
    result: getResult(game, player),
    endReason: game.endReason,
  };
}
