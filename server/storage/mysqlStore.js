import { inTransaction } from './database.js';

const toGame = (rows) => ({
  board: rows[0].board,
  bag: rows[0].bag,
  players: rows.map(({ rack, score }) => ({ rack, score })),
  currentPlayer: rows[0].current_player,
  consecutivePasses: rows[0].consecutive_passes,
  status: rows[0].status,
  winner: rows[0].winner,
  endReason: rows[0].end_reason,
});

// The columns in games that change during a game, in the same order as in the SQL below.
const gameValues = (game) => [
  game.status,
  game.currentPlayer,
  game.consecutivePasses,
  game.winner,
  game.endReason,
  JSON.stringify(game.board),
  JSON.stringify(game.bag),
];

// Values are always sent separately from the SQL (as ?), which prevents SQL injection.
export function createMysqlStore(pool) {
  return {
    create({ game, tokenHash, inviteHash }) {
      return inTransaction(pool, async (connection) => {
        const [{ insertId }] = await connection.execute(
          `INSERT INTO games
             (status, current_player, consecutive_passes, winner, end_reason, board, bag, invite_hash)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [...gameValues(game), inviteHash],
        );
        for (const [seat, { rack, score }] of game.players.entries()) {
          await connection.execute(
            'INSERT INTO players (game_id, seat, token_hash, rack, score) VALUES (?, ?, ?, ?, ?)',
            [insertId, seat, seat === 0 ? tokenHash : null, JSON.stringify(rack), score],
          );
        }
      });
    },

    // Uses up the invite. Returns false if the code is unknown or already used.
    join({ inviteHash, tokenHash }) {
      return inTransaction(pool, async (connection) => {
        // FOR UPDATE makes a simultaneous join wait, and then find that the invite is gone.
        const [[found]] = await connection.execute(
          'SELECT id FROM games WHERE invite_hash = ? FOR UPDATE',
          [inviteHash],
        );
        if (!found) return false;

        await connection.execute('UPDATE games SET invite_hash = NULL WHERE id = ?', [found.id]);
        await connection.execute(
          'UPDATE players SET token_hash = ? WHERE game_id = ? AND seat = 1',
          [tokenHash, found.id],
        );
        return true;
      });
    },

    // Reads everything in one query, so the game cannot change halfway through.
    async findByToken(tokenHash) {
      const [rows] = await pool.execute(
        `SELECT games.*, me.seat AS my_seat, players.rack, players.score,
                players.token_hash IS NOT NULL AS joined
         FROM players AS me
         JOIN games ON games.id = me.game_id
         JOIN players ON players.game_id = games.id
         WHERE me.token_hash = ?
         ORDER BY players.seat`,
        [tokenHash],
      );
      if (rows.length === 0) return null;
      return {
        id: rows[0].id,
        game: toGame(rows),
        version: rows[0].version,
        player: rows[0].my_seat,
        opponentJoined: rows.every(({ joined }) => Boolean(joined)),
      };
    },

    // Only saves if nobody else has saved since the game was read. Returns whether it was saved.
    save({ id, game, version }) {
      return inTransaction(pool, async (connection) => {
        const [{ affectedRows }] = await connection.execute(
          `UPDATE games
           SET status = ?, current_player = ?, consecutive_passes = ?, winner = ?, end_reason = ?,
               board = ?, bag = ?, version = version + 1
           WHERE id = ? AND version = ?`,
          [...gameValues(game), id, version],
        );
        if (affectedRows === 0) return false;

        for (const [seat, { rack, score }] of game.players.entries()) {
          await connection.execute(
            'UPDATE players SET rack = ?, score = ? WHERE game_id = ? AND seat = ?',
            [JSON.stringify(rack), score, id, seat],
          );
        }
        return true;
      });
    },
  };
}
